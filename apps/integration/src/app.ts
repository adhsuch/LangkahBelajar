import { catalogQuerySchema, type Activity, type Material, type MaterialFormat, type SkillCode } from "@langkahbelajar/shared";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";
import { ZodError } from "zod";
import { translateActivities, translateMaterials } from "./acl";
import {
  extractNusaJejakDestinations,
  fetchWikipediaEnrichment,
  translateNusaJejakDestinationsToActivities,
  translateNusaJejakDestinationsToMaterials,
  translateNusaJejakEventsToActivities,
  translateNusaJejakEventsToMaterials,
  translateSenandikaDestinationsToActivities,
  translateSenandikaDestinationsToMaterials,
} from "./partners";
import { ProviderClient, ProviderError } from "./provider-client";

export interface PartnerClients {
  nusaJejak?: ProviderClient;
  senandika?: ProviderClient;
  wikipedia?: ProviderClient;
}

export interface FallbackCatalog {
  materials: (skillCode: SkillCode, level: number, format?: MaterialFormat) => Material[];
  activities: (skillCode: SkillCode, level: number) => Activity[];
}

export interface IntegrationDeps {
  apiKey: string;
  materials?: ProviderClient;
  activities?: ProviderClient;
  partners?: PartnerClients;
  fallback?: FallbackCatalog;
  cacheTtlMs: number;
  log?: (event: string, fields: Record<string, unknown>) => void;
}

const STATUS_BY_CODE = { TIMEOUT: 504, RATE_LIMITED: 429, UPSTREAM_ERROR: 502, UNREACHABLE: 503, INVALID_RESPONSE: 502 } as const;

function dedupeBy<T>(items: T[], idOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const id = idOf(item);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function createIntegrationApp({ apiKey, materials, activities, partners, fallback, cacheTtlMs, log }: IntegrationDeps) {
  const app = express();
  app.disable("x-powered-by");
  // shortcut: in-memory last-good cache, the core keeps the durable copy in PostgreSQL.
  const cache = new Map<string, { data: unknown[]; storedAt: number }>();
  const wikiCache = new Map<string, string>();

  const requireKey: RequestHandler = (req, res, next) => {
    const given = Buffer.from(req.get("x-api-key") ?? "");
    const expected = Buffer.from(apiKey);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      res.status(401).json({ error: { code: "INVALID_API_KEY" } });
      return;
    }
    next();
  };

  async function serve<T>(key: string, load: () => Promise<T[]>): Promise<{ data: T[]; source: "live" | "cache" }> {
    try {
      const data = await load();
      if (data.length > 0) cache.set(key, { data, storedAt: Date.now() });
      return { data, source: "live" };
    } catch (error) {
      const stored = cache.get(key);
      if (stored && Date.now() - stored.storedAt < cacheTtlMs) return { data: stored.data as T[], source: "cache" };
      throw error;
    }
  }

  async function serveOptional<T>(key: string, load: () => Promise<T[]>): Promise<{ data: T[]; source: "live" | "cache" | "failed" }> {
    try {
      const data = await load();
      if (data.length > 0) cache.set(key, { data, storedAt: Date.now() });
      return { data, source: "live" };
    } catch {
      const stored = cache.get(key);
      if (stored && Date.now() - stored.storedAt < cacheTtlMs) return { data: stored.data as T[], source: "cache" };
      return { data: [], source: "failed" };
    }
  }

  const configuredProviders = () =>
    [materials, activities, partners?.nusaJejak, partners?.senandika, partners?.wikipedia].filter((c): c is ProviderClient => Boolean(c));

  app.get("/", (_req, res) =>
    void res.json({
      service: "langkahbelajar-integration",
      description: "Cross-group integration service (ACL, cache, and fallback) for LangkahBelajar.",
      endpoints: ["/health", "/v1/materials", "/v1/activities", "/v1/status"],
      providers: configuredProviders().map((c) => c.options.name),
    }),
  );
  app.get("/health", (_req, res) => void res.json({ status: "ok" }));
  app.use("/v1", requireKey);

  // The strict query schema drops the request if anything beyond skill, level, and format is sent.
  app.get("/v1/materials", async (req, res) => {
    const { skill_code, level, format } = catalogQuerySchema.parse(req.query);
    const params = { skill_code, level: String(level), ...(format ? { format } : {}) };
    const basePromise = materials
      ? serve<Material>(`materials:${skill_code}:${level}:${format ?? ""}`, async () =>
          translateMaterials(await materials.get("/materials", params), (count) => log?.("acl_rejected", { provider: "materials", count })),
        )
      : Promise.resolve({ data: fallback ? fallback.materials(skill_code, level, format) : [], source: "live" as const });

    const partnerPromises: Array<Promise<{ data: Material[]; source: "live" | "cache" | "failed" }>> = [];
    if (partners?.nusaJejak) {
      const nusaJejak = partners.nusaJejak;
      // The key unlocks NusaJejak's partner catalog; without it the public catalog is used.
      const nusaJejakPath = nusaJejak.options.apiKey ? "partner/destinations" : "destinations";
      const wikipedia = partners.wikipedia;
      partnerPromises.push(
        serveOptional<Material>(`nusajejak:materials:${skill_code}:${level}:${format ?? ""}`, async () => {
          if (skill_code === "ENGAGEMENT" || skill_code === "ROUTINE") {
            const events = await nusaJejak.get("events");
            return translateNusaJejakEventsToMaterials(events, skill_code, level, format, (count) => log?.("acl_rejected", { provider: "nusajejak-events", count }));
          }
          const destinations = await nusaJejak.get(nusaJejakPath);
          const wikiSummaries =
            wikipedia && skill_code === "READING" && (!format || format === "TEXT")
              ? await fetchWikipediaEnrichment(wikipedia, extractNusaJejakDestinations(destinations), wikiCache)
              : {};
          return translateNusaJejakDestinationsToMaterials(destinations, skill_code, level, format, wikiSummaries, (count) =>
            log?.("acl_rejected", { provider: "nusajejak", count }),
          );
        }),
      );
    }
    if (partners?.senandika) {
      const senandika = partners.senandika;
      const senandikaPath = senandika.options.apiKey ? "partner/destinations" : "destinations";
      partnerPromises.push(
        serveOptional<Material>(`senandika:materials:${skill_code}:${level}:${format ?? ""}`, async () => {
          const destinations = await senandika.get(senandikaPath);
          return translateSenandikaDestinationsToMaterials(destinations, skill_code, level, format, (count) =>
            log?.("acl_rejected", { provider: "senandika-sunyi", count }),
          );
        }),
      );
    }

    const [baseResult, ...partnerResults] = await Promise.allSettled([basePromise, ...partnerPromises]);
    const partnerItems = partnerResults.flatMap((result) => (result.status === "fulfilled" ? result.value.data : []));

    if (baseResult.status === "fulfilled") {
      res.json({
        data: dedupeBy([...baseResult.value.data, ...partnerItems], (item) => item.materialId),
        source: baseResult.value.source,
      });
      return;
    }
    if (partnerItems.length > 0) {
      const anyLive = partnerResults.some((result) => result.status === "fulfilled" && result.value.source === "live" && result.value.data.length > 0);
      res.json({ data: dedupeBy(partnerItems, (item) => item.materialId), source: anyLive ? "live" : "cache" });
      return;
    }
    throw baseResult.reason;
  });

  app.get("/v1/activities", async (req, res) => {
    const { skill_code, level } = catalogQuerySchema.omit({ format: true }).parse(req.query);
    const basePromise = activities
      ? serve<Activity>(`activities:${skill_code}:${level}`, async () =>
          translateActivities(await activities.get("/activities", { skill_code, level: String(level) }), level, (count) =>
            log?.("acl_rejected", { provider: "activities", count }),
          ),
        )
      : Promise.resolve({ data: fallback ? fallback.activities(skill_code, level) : [], source: "live" as const });

    const partnerPromises: Array<Promise<{ data: Activity[]; source: "live" | "cache" | "failed" }>> = [];
    if (partners?.nusaJejak) {
      const nusaJejak = partners.nusaJejak;
      // The key unlocks NusaJejak's partner catalog; without it the public catalog is used.
      const nusaJejakPath = nusaJejak.options.apiKey ? "partner/destinations" : "destinations";
      partnerPromises.push(
        serveOptional<Activity>(`nusajejak:activities:${skill_code}:${level}`, async () => {
          if (skill_code === "ENGAGEMENT" || skill_code === "ROUTINE") {
            const events = await nusaJejak.get("events");
            return translateNusaJejakEventsToActivities(events, skill_code, level, (count) => log?.("acl_rejected", { provider: "nusajejak-events", count }));
          }
          const destinations = await nusaJejak.get(nusaJejakPath);
          return translateNusaJejakDestinationsToActivities(destinations, skill_code, level, (count) =>
            log?.("acl_rejected", { provider: "nusajejak", count }),
          );
        }),
      );
    }
    if (partners?.senandika) {
      const senandika = partners.senandika;
      const senandikaPath = senandika.options.apiKey ? "partner/destinations" : "destinations";
      partnerPromises.push(
        serveOptional<Activity>(`senandika:activities:${skill_code}:${level}`, async () => {
          const destinations = await senandika.get(senandikaPath);
          return translateSenandikaDestinationsToActivities(destinations, skill_code, level, (count) =>
            log?.("acl_rejected", { provider: "senandika-sunyi", count }),
          );
        }),
      );
    }

    const [baseResult, ...partnerResults] = await Promise.allSettled([basePromise, ...partnerPromises]);
    const partnerItems = partnerResults.flatMap((result) => (result.status === "fulfilled" ? result.value.data : []));

    if (baseResult.status === "fulfilled") {
      res.json({
        data: dedupeBy([...baseResult.value.data, ...partnerItems], (item) => item.activityId),
        source: baseResult.value.source,
      });
      return;
    }
    if (partnerItems.length > 0) {
      const anyLive = partnerResults.some((result) => result.status === "fulfilled" && result.value.source === "live" && result.value.data.length > 0);
      res.json({ data: dedupeBy(partnerItems, (item) => item.activityId), source: anyLive ? "live" : "cache" });
      return;
    }
    throw baseResult.reason;
  });

  app.get("/v1/status", (_req, res) => {
    const view = (client: ProviderClient) => ({
      name: client.options.name,
      lastSuccessAt: client.lastSuccessAt,
      lastError: client.lastError,
      rateLimitedUntil: client.rateLimitedUntil,
    });
    res.json({ providers: configuredProviders().map(view) });
  });

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) return void res.status(400).json({ error: { code: "VALIDATION_ERROR" } });
    if (error instanceof ProviderError) return void res.status(STATUS_BY_CODE[error.code]).json({ error: { code: error.code } });
    log?.("unhandled_error", { error: error instanceof Error ? error.message : String(error) });
    res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
  };
  app.use(onError);
  return app;
}
