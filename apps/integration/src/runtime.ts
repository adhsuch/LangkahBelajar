import { z } from "zod";
import { activities as simActivities, materials as simMaterials } from "../../provider-sim/src/data";
import { translateActivities, translateMaterials } from "./acl";
import { createIntegrationApp, type FallbackCatalog, type PartnerClients } from "./app";
import { ProviderClient } from "./provider-client";

const optionalUrl = z
  .string()
  .optional()
  .transform((value) => (value && value.trim().length > 0 ? value.trim() : undefined))
  .pipe(z.url().optional());

export const log = (event: string, fields: Record<string, unknown>) =>
  console.log(JSON.stringify({ time: new Date().toISOString(), service: "integration", event, ...fields }));

const builtInFallback: FallbackCatalog = {
  materials: (skillCode, level, format) =>
    translateMaterials({
      data: simMaterials.filter((item) => item.skill_code === skillCode && item.level === level && (!format || item.format === format)),
    }),
  activities: (skillCode, level) =>
    translateActivities({ data: simActivities.filter((item) => item.skill_code === skillCode && item.level === level) }, level),
};

export function createRuntimeConfig(source: NodeJS.ProcessEnv = process.env) {
  const isVercel = Boolean(source.VERCEL);
  const parsed = z
    .object({
      PORT: z.coerce.number().int().positive().default(4100),
      HOST: z.string().default("0.0.0.0"),
      INTEGRATION_API_KEY: z.string().min(1),
      MATERIAL_PROVIDER_URL: optionalUrl,
      ACTIVITY_PROVIDER_URL: optionalUrl,
      MATERIAL_PROVIDER_API_KEY: z.string().optional(),
      ACTIVITY_PROVIDER_API_KEY: z.string().optional(),
      NUSAJEJAK_API_URL: optionalUrl,
      NUSAJEJAK_API_KEY: z.string().optional(),
      SENANDIKA_API_URL: optionalUrl,
      SENANDIKA_API_KEY: z.string().optional(),
      WIKIPEDIA_API_URL: optionalUrl,
      PROVIDER_TIMEOUT_MS: z.coerce.number().int().positive().default(2500),
      PROVIDER_RETRIES: z.coerce.number().int().min(0).max(3).default(1),
      CACHE_TTL_MINUTES: z.coerce.number().positive().default(60),
    })
    .parse(source);
  return {
    ...parsed,
    NUSAJEJAK_API_URL: parsed.NUSAJEJAK_API_URL ?? (isVercel ? "https://nusajejak.stei.site/api" : undefined),
    SENANDIKA_API_URL: parsed.SENANDIKA_API_URL ?? (isVercel ? "https://senandika-sunyi.azmizaf.my.id/api" : undefined),
    WIKIPEDIA_API_URL: parsed.WIKIPEDIA_API_URL ?? (isVercel ? "https://id.wikipedia.org/api/rest_v1/page/summary/" : undefined),
  };
}

export function createRuntimeApp(source: NodeJS.ProcessEnv = process.env) {
  const env = createRuntimeConfig(source);

  const client = (name: string, baseUrl: string, apiKey?: string, extra: Partial<{ userAgent: string; timeoutMs: number; retries: number }> = {}) =>
    new ProviderClient({
      name,
      baseUrl,
      apiKey: apiKey || undefined,
      userAgent: extra.userAgent,
      timeoutMs: extra.timeoutMs ?? env.PROVIDER_TIMEOUT_MS,
      retries: extra.retries ?? env.PROVIDER_RETRIES,
      log,
    });

  const partners: PartnerClients = {
    ...(env.NUSAJEJAK_API_URL ? { nusaJejak: client("nusajejak", env.NUSAJEJAK_API_URL, env.NUSAJEJAK_API_KEY) } : {}),
    ...(env.SENANDIKA_API_URL ? { senandika: client("senandika-sunyi", env.SENANDIKA_API_URL, env.SENANDIKA_API_KEY, { retries: 0 }) } : {}),
    ...(env.WIKIPEDIA_API_URL
      ? {
          wikipedia: client("wikipedia-id", env.WIKIPEDIA_API_URL, undefined, {
            userAgent: "LangkahBelajar-TST/1.0 (kelompok-nex)",
            timeoutMs: Math.min(env.PROVIDER_TIMEOUT_MS, 1800),
            retries: 0,
          }),
        }
      : {}),
  };

  const app = createIntegrationApp({
    apiKey: env.INTEGRATION_API_KEY,
    ...(env.MATERIAL_PROVIDER_URL ? { materials: client("material-provider", env.MATERIAL_PROVIDER_URL, env.MATERIAL_PROVIDER_API_KEY) } : {}),
    ...(env.ACTIVITY_PROVIDER_URL ? { activities: client("activity-provider", env.ACTIVITY_PROVIDER_URL, env.ACTIVITY_PROVIDER_API_KEY) } : {}),
    partners,
    fallback: builtInFallback,
    cacheTtlMs: env.CACHE_TTL_MINUTES * 60 * 1000,
    log,
  });

  return { app, env, partnerNames: Object.keys(partners) };
}
