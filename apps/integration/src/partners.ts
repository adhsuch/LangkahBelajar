import { activitySchema, materialSchema, type Activity, type Material, type MaterialFormat, type SkillCode } from "@langkahbelajar/shared";
import { z } from "zod";
import { ProviderClient } from "./provider-client";

const SAFE_HTTPS = /^https:\/\//i;

const nusaJejakDestinationSchema = z.object({
  id: z.string().min(1),
  slug: z.string().optional(),
  name: z.string().min(1),
  province: z.string().min(1),
  regency: z.string().optional(),
  category: z.string().min(1),
  summary: z.string().min(1),
  overview: z.string().optional(),
  etiquette: z.array(z.string().min(1)).default([]),
  coverImageUrl: z.string().optional(),
  narrative: z.object({ title: z.string().optional(), body: z.string().min(1) }).optional(),
});

const nusaJejakEventSchema = z.object({
  id: z.string().min(1),
  destinationId: z.string().optional(),
  title: z.string().min(1),
  description: z.string().optional(),
  meetingPoint: z.string().optional(),
  startAt: z.string().optional(),
  status: z.string().optional(),
  destination: z.object({ name: z.string().min(1), province: z.string().optional(), coverImageUrl: z.string().optional() }).optional(),
});

const senandikaDestinationSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String).optional(),
  slug: z.string().optional(),
  name: z.string().min(1).optional(),
  title: z.string().min(1).optional(),
  category: z.string().optional(),
  summary: z.string().optional(),
  overview: z.string().optional(),
  review: z.string().optional(),
  editorialReview: z.string().optional(),
  access: z.string().optional(),
  etiquette: z.union([z.array(z.string()), z.string()]).optional(),
  cost: z.string().optional(),
  costRange: z.string().optional(),
  estimatedCost: z.union([z.number(), z.string()]).optional(),
  checked_on: z.string().optional(),
  coverImageUrl: z.string().optional(),
  imageUrl: z.string().optional(),
});

const wikiSummarySchema = z.object({
  title: z.string().optional(),
  extract: z.string().min(1),
});

export type NusaJejakDestination = z.infer<typeof nusaJejakDestinationSchema>;
export type NusaJejakEvent = z.infer<typeof nusaJejakEventSchema>;
export type SenandikaDestination = z.infer<typeof senandikaDestinationSchema>;

const clip = (text: string, max: number) => {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
};

const textDataUrl = (text: string) => `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;

const slugId = (raw: string) =>
  raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "item";

const WIKI_TITLES: Record<string, string> = {
  ubud: "Ubud",
  kotagede: "Kotagede",
  "wae-rebo": "Wae_Rebo",
  "kampung-naga": "Kampung_Naga",
  "pulau-penyengat": "Pulau_Penyengat",
  "desa-penglipuran": "Desa_Penglipuran",
  "situs-gunung-padang": "Situs_Gunung_Padang",
  "tenganan-pegringsingan": "Tenganan",
  "desa-trunyan": "Trunyan",
  "kanekes-baduy": "Suku_Badui",
  "museum-kaa": "Museum_Konferensi_Asia_Afrika",
};

const DAY_FORMAT = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

function parseList<T>(payload: unknown, schema: z.ZodType<T>, onRejected?: (count: number) => void): T[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as { items?: unknown }).items)
      ? (payload as { items: unknown[] }).items
      : payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)
        ? (payload as { data: unknown[] }).data
        : null;
  if (!rawList) return [];
  const items: T[] = [];
  for (const entry of rawList) {
    const parsed = schema.safeParse(entry);
    if (parsed.success) items.push(parsed.data);
  }
  const rejected = rawList.length - items.length;
  if (rejected > 0) onRejected?.(rejected);
  return items;
}

export function translateNusaJejakDestinationsToMaterials(
  payload: unknown,
  skillCode: SkillCode,
  level: number,
  format?: MaterialFormat,
  wikiSummaries: Record<string, string> = {},
  onRejected?: (count: number) => void,
): Material[] {
  const destinations = parseList(payload, nusaJejakDestinationSchema, onRejected);
  const out: Material[] = [];
  const selected = destinations.slice(0, 4);

  for (const dest of selected) {
    const id = slugId(dest.id);
    if (skillCode === "READING") {
      if ((!format || format === "VISUAL") && dest.coverImageUrl && SAFE_HTTPS.test(dest.coverImageUrl)) {
        out.push(
          materialSchema.parse({
            materialId: `nusajejak-vis-${id}`,
            version: "1",
            skillCode: "READING",
            level,
            format: "VISUAL",
            mediaUrl: dest.coverImageUrl,
            title: clip(`NusaJejak: ${dest.name} (${dest.province})`, 120),
          }),
        );
      }
      if (!format || format === "TEXT") {
        const extra = wikiSummaries[dest.id] ?? dest.narrative?.body ?? dest.overview ?? "";
        const body = `${dest.name} (${dest.province}). ${dest.summary}${extra ? ` ${clip(extra, 220)}` : ""}`;
        out.push(
          materialSchema.parse({
            materialId: `nusajejak-txt-${id}`,
            version: "1",
            skillCode: "READING",
            level,
            format: "TEXT",
            mediaUrl: textDataUrl(body),
            title: clip(`Cerita NusaJejak: ${dest.name}`, 120),
          }),
        );
      }
    } else if (skillCode === "INSTRUCTIONS" && dest.etiquette.length >= 2 && (!format || format === "TEXT")) {
      const stepsText = dest.etiquette.map((rule, idx) => `${idx + 1}. ${rule}`).join(" ");
      out.push(
        materialSchema.parse({
          materialId: `nusajejak-etq-${id}`,
          version: "1",
          skillCode: "INSTRUCTIONS",
          level,
          format: "TEXT",
          mediaUrl: textDataUrl(`Aturan berkunjung ke ${dest.name}: ${stepsText}`),
          title: clip(`Etika NusaJejak: ${dest.name}`, 120),
        }),
      );
    }
  }
  return out;
}

export function translateNusaJejakEventsToMaterials(
  payload: unknown,
  skillCode: SkillCode,
  level: number,
  format?: MaterialFormat,
  onRejected?: (count: number) => void,
): Material[] {
  if (skillCode !== "ENGAGEMENT" && skillCode !== "ROUTINE") return [];
  const events = parseList(payload, nusaJejakEventSchema, onRejected).filter((ev) => !ev.status || ev.status === "PUBLISHED");
  const out: Material[] = [];
  for (const ev of events.slice(0, 3)) {
    const id = slugId(ev.id);
    if ((!format || format === "VISUAL") && ev.destination?.coverImageUrl && SAFE_HTTPS.test(ev.destination.coverImageUrl)) {
      out.push(
        materialSchema.parse({
          materialId: `nusajejak-evt-vis-${id}`,
          version: "1",
          skillCode,
          level,
          format: "VISUAL",
          mediaUrl: ev.destination.coverImageUrl,
          title: clip(`Kegiatan NusaJejak: ${ev.title}`, 120),
        }),
      );
    }
    if (!format || format === "TEXT") {
      const place = ev.destination?.name ?? ev.meetingPoint ?? "komunitas lokal";
      const text = `Kegiatan budaya NusaJejak: ${ev.title} di ${place}. ${ev.description ?? "Cocok untuk aktivitas belajar bersama pendamping."}`;
      out.push(
        materialSchema.parse({
          materialId: `nusajejak-evt-txt-${id}`,
          version: "1",
          skillCode,
          level,
          format: "TEXT",
          mediaUrl: textDataUrl(text),
          title: clip(`Jadwal NusaJejak: ${ev.title}`, 120),
        }),
      );
    }
  }
  return out;
}

export function translateNusaJejakDestinationsToActivities(
  payload: unknown,
  skillCode: SkillCode,
  level: number,
  onRejected?: (count: number) => void,
): Activity[] {
  const destinations = parseList(payload, nusaJejakDestinationSchema, onRejected);
  if (destinations.length === 0) return [];
  const out: Activity[] = [];

  if (skillCode === "INSTRUCTIONS") {
    const maxSteps = level === 1 ? 2 : 3;
    for (const dest of destinations.filter((item) => item.etiquette.length >= 2).slice(0, 2)) {
      const ordered = [...new Set(dest.etiquette.map((rule) => clip(rule, 95)))].slice(0, maxSteps);
      if (ordered.length < 2) continue;
      const options = [...ordered].reverse();
      out.push(
        activitySchema.parse({
          activityId: `nusajejak-inst-${slugId(dest.id)}-l${level}`,
          version: "1",
          skillCode: "INSTRUCTIONS",
          level,
          title: clip(`Etika Berkunjung: ${dest.name}`, 120),
          steps: [{ instruction: clip(`Urutkan aturan berkunjung ke ${dest.name}.`, 300) }],
          response: { kind: "order", options },
          example: clip(`Langkah pertama: ${ordered[0]}`, 300),
          hint: "Pilih aturan dari langkah pertama sampai selesai.",
          answerRule: { type: "ordered", values: ordered },
        }),
      );
    }
  } else if (skillCode === "READING") {
    const provinces = [...new Set(destinations.map((item) => clip(item.province, 95)))];
    for (const dest of destinations.slice(0, 2)) {
      const answer = clip(dest.province, 95);
      const distractors = provinces.filter((prov) => prov !== answer).slice(0, 2);
      const options = [answer, ...distractors];
      if (options.length < 2) continue;
      out.push(
        activitySchema.parse({
          activityId: `nusajejak-read-${slugId(dest.id)}-l${level}`,
          version: "1",
          skillCode: "READING",
          level,
          title: clip(`Membaca Budaya: ${dest.name}`, 120),
          steps: [{ instruction: clip(`${dest.name}: ${dest.summary} Di provinsi mana tempat ini?`, 300) }],
          response: { kind: "choice", options },
          hint: clip(`Kategori budaya: ${dest.category}.`, 300),
          answerRule: { type: "exact", value: answer },
        }),
      );
    }
  } else if (skillCode === "WRITING") {
    const targetWord = destinations[0]?.name.split(/\s+/)[0]?.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8) || "UBUD";
    out.push(
      activitySchema.parse({
        activityId: `nusajejak-write-${slugId(destinations[0]!.id)}-l${level}`,
        version: "1",
        skillCode: "WRITING",
        level,
        title: clip(`Menyalin Kata Budaya: ${targetWord}`, 120),
        steps: [{ instruction: `Salin kata ${targetWord} di kertas bersama pendamping.` }],
        response: { kind: "paper", target: targetWord },
        example: `Tulis huruf demi huruf: ${targetWord}`,
        answerRule: { type: "caregiver_confirmation" },
      }),
    );
  }
  return out;
}

export function translateNusaJejakEventsToActivities(
  payload: unknown,
  skillCode: SkillCode,
  level: number,
  onRejected?: (count: number) => void,
): Activity[] {
  if (skillCode !== "ENGAGEMENT" && skillCode !== "ROUTINE") return [];
  const events = parseList(payload, nusaJejakEventSchema, onRejected).filter((ev) => !ev.status || ev.status === "PUBLISHED");
  return events.slice(0, 2).map((ev) => {
    const place = ev.destination?.name ?? ev.meetingPoint ?? "komunitas lokal";
    const day = ev.startAt && !Number.isNaN(Date.parse(ev.startAt)) ? DAY_FORMAT.format(new Date(ev.startAt)) : null;
    const about = `Kegiatannya di ${place}${day ? `, ${day}` : ""}.${ev.description ? ` ${ev.description}` : ""}`;
    return activitySchema.parse({
      activityId: `nusajejak-evt-${slugId(ev.id)}-l${level}`,
      // Version 2 carries the event details; the core caches activities by id and version.
      version: "2",
      skillCode,
      level,
      title: clip(`Kegiatan Budaya: ${ev.title}`, 120),
      steps: [
        { instruction: clip(`Dengarkan pendamping membacakan info kegiatan ${ev.title}.`, 300) },
        { instruction: clip(about, 300) },
        { instruction: "Ceritakan satu hal yang kamu suka dari kegiatan ini." },
      ],
      response: { kind: "done" },
      hint: "Pendamping membacakan info kegiatan, lalu anak bercerita. Tekan Sudah di setiap langkah.",
      answerRule: { type: "completion" },
    });
  });
}

export function translateSenandikaDestinationsToMaterials(
  payload: unknown,
  skillCode: SkillCode,
  level: number,
  format?: MaterialFormat,
  onRejected?: (count: number) => void,
): Material[] {
  if (skillCode !== "READING" && skillCode !== "COUNTING") return [];
  const destinations = parseList(payload, senandikaDestinationSchema, onRejected);
  const out: Material[] = [];
  for (const dest of destinations.slice(0, 3)) {
    const name = dest.name ?? dest.title;
    if (!name) continue;
    const id = slugId(dest.id ?? dest.slug ?? name);
    const img = dest.coverImageUrl ?? dest.imageUrl;
    if ((!format || format === "VISUAL") && img && SAFE_HTTPS.test(img)) {
      out.push(
        materialSchema.parse({
          materialId: `senandika-vis-${id}`,
          version: "1",
          skillCode,
          level,
          format: "VISUAL",
          mediaUrl: img,
          title: clip(`Senandika Sunyi: ${name}`, 120),
        }),
      );
    }
    if (!format || format === "TEXT") {
      const desc = dest.review ?? dest.summary ?? dest.overview ?? dest.editorialReview ?? "Destinasi budaya terkurasi di Bali.";
      const costText = dest.cost ?? dest.costRange;
      const cost = costText ? ` Biaya: ${costText}.` : "";
      const etq = typeof dest.etiquette === "string" && dest.etiquette ? ` Etika: ${dest.etiquette}` : "";
      out.push(
        materialSchema.parse({
          materialId: `senandika-txt-${id}`,
          version: "1",
          skillCode,
          level,
          format: "TEXT",
          mediaUrl: textDataUrl(`${name} (Bali). ${clip(desc, 220)}${cost}${etq}`),
          title: clip(`Senandika Sunyi: ${name}`, 120),
        }),
      );
    }
  }
  return out;
}

export function translateSenandikaDestinationsToActivities(
  payload: unknown,
  skillCode: SkillCode,
  level: number,
  onRejected?: (count: number) => void,
): Activity[] {
  const destinations = parseList(payload, senandikaDestinationSchema, onRejected);
  if (destinations.length === 0) return [];
  const out: Activity[] = [];

  if (skillCode === "COUNTING") {
    for (const [index, dest] of destinations.slice(0, 2).entries()) {
      const name = dest.name ?? dest.title;
      if (!name) continue;
      const baseCount = Math.min(5, level + 1 + index);
      const extraCount = level === 1 ? 1 : 2;
      const total = String(baseCount + extraCount);
      const options = [String(baseCount), total, String(baseCount + extraCount + 1)];
      out.push(
        activitySchema.parse({
          activityId: `senandika-count-${slugId(dest.id ?? dest.slug ?? name)}-l${level}`,
          version: "1",
          skillCode: "COUNTING",
          level,
          title: clip(`Berhitung Kunjungan: ${name}`, 120),
          steps: [{ instruction: clip(`Di ${name} ada ${baseCount} tiket anak dan ${extraCount} tiket pendamping. Berapa jumlah semua tiket?`, 300) }],
          response: { kind: "choice", options },
          hint: `Hitung gabungan ${baseCount} dan ${extraCount}.`,
          answerRule: { type: "exact", value: total },
        }),
      );
    }
  } else if (skillCode === "READING") {
    const CATEGORY_ID: Record<string, string> = { Nature: "Wisata Alam", Food: "Kuliner Lokal", Culture: "Situs Budaya" };
    const dest = destinations[0];
    const name = dest?.name ?? dest?.title;
    if (name && dest?.category) {
      const answer = clip(CATEGORY_ID[dest.category] ?? dest.category, 95);
      const options = [...new Set([answer, "Wisata Alam", "Kuliner Lokal", "Situs Budaya"])].slice(0, 3);
      out.push(
        activitySchema.parse({
          activityId: `senandika-read-${slugId(dest.id ?? dest.slug ?? name)}-l${level}`,
          version: "1",
          skillCode: "READING",
          level,
          title: clip(`Kenali Bali: ${name}`, 120),
          steps: [{ instruction: clip(`${name} adalah destinasi terkurasi di Bali. Apa kategorinya?`, 300) }],
          response: { kind: "choice", options },
          answerRule: { type: "exact", value: answer },
        }),
      );
    }
  }
  return out;
}

export async function fetchWikipediaEnrichment(
  wikipedia: ProviderClient,
  destinations: NusaJejakDestination[],
  cache: Map<string, string>,
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const targets = destinations.slice(0, 2);
  await Promise.allSettled(
    targets.map(async (dest) => {
      const cached = cache.get(dest.id);
      if (cached) {
        result[dest.id] = cached;
        return;
      }
      const wikiTitle = WIKI_TITLES[dest.id] ?? dest.name.replace(/\s+/g, "_");
      const raw = await wikipedia.get(encodeURIComponent(wikiTitle));
      const parsed = wikiSummarySchema.safeParse(raw);
      if (parsed.success) {
        const short = clip(parsed.data.extract, 220);
        cache.set(dest.id, short);
        result[dest.id] = short;
      }
    }),
  );
  return result;
}

export function extractNusaJejakDestinations(payload: unknown): NusaJejakDestination[] {
  return parseList(payload, nusaJejakDestinationSchema);
}
