LangkahBelajar — Cross-Group Integration Service (Tugas 3 II3160 TST x II3140 PWAM)
Team: Ibrahim Ferizarizqi Permana (18224120) & Adham Sachadeva Purwadi (18224030)
Core Service (STB): https://nex.stei.site/api (Swagger: https://nex.stei.site/api/docs)

1. PURPOSE & ARCHITECTURE
This service runs outside the STB (e.g. Vercel Serverless or standalone Node/Docker)
and acts as an Anti-Corruption Layer (ACL), in-memory cache, and resilience boundary
between LangkahBelajar's core microservice and external partner APIs.
No child profile, nickname, progress, or diagnosis ever leaves LangkahBelajar;
outbound calls carry only skill_code, level, and format (or public catalog reads).

2. INTEGRATED EXTERNAL APIS
- Partner 1: NusaJejak (Tourism & Culture Exchange, K02)
  Base URL : https://nusajejak.stei.site/api
  Auth     : Uses GET /partner/destinations with X-API-Key when NUSAJEJAK_API_KEY is set
             (per-group key issued by NusaJejak); otherwise falls back to public GET /destinations.
             GET /events stays public.
  Endpoints: GET /partner/destinations (or GET /destinations), GET /events
  Mapping  :
    * Destinations -> READING materials (VISUAL Wikimedia images + TEXT cultural cards),
                      INSTRUCTIONS ordered etiquette activities, READING quiz, WRITING words
    * Events       -> ENGAGEMENT / ROUTINE cultural activity recommendations for caregivers

- Partner 2: Senandika Sunyi (Tourism & Culture Exchange, K02)
  Base URL : https://senandika-sunyi.stei.site/api
  Auth     : Uses GET /partner/destinations with X-API-Key when SENANDIKA_API_KEY is set;
             otherwise falls back to public read-only GET /destinations.
  Endpoints: GET /partner/destinations (or GET /destinations)
  Mapping  :
    * Curated Bali destinations -> COUNTING exercises & Bali cultural READING materials
    * Resilience: if upstream is offline (e.g. HTTP 5xx / Cloudflare 1033), the ACL
      records lastError in /v1/status and falls back without failing requests.

- Public API Enrichment: Wikipedia Indonesia REST API
  Base URL : https://id.wikipedia.org/api/rest_v1/page/summary/
  Headers  : User-Agent: LangkahBelajar-TST/1.0 (kelompok-nex)
  Mapping  : Enriches NusaJejak TEXT reading cards with Indonesian summaries.

3. INTEGRATION SERVICE ENDPOINTS
- GET /           : Public service metadata and active provider list
- GET /health     : Health check ({ "status": "ok" })
- GET /v1/materials?skill_code=READING&level=1[&format=VISUAL|TEXT|AUDIO]  (Header: x-api-key)
- GET /v1/activities?skill_code=INSTRUCTIONS&level=2                       (Header: x-api-key)
- GET /v1/status  : Provider health, lastSuccessAt, lastError, rateLimitedUntil (Header: x-api-key)

4. DEPLOY TO VERCEL (OUTSIDE STB)
Option A — Vercel Dashboard (GitHub):
  1. Import repository https://github.com/adhsuch/LangkahBelajar
  2. Set Root Directory to: apps/integration
  3. Set Environment Variable:
     - INTEGRATION_API_KEY = <same secret as STB .env>
     (Optional: NUSAJEJAK_API_KEY, SENANDIKA_API_KEY; overrides: NUSAJEJAK_API_URL, SENANDIKA_API_URL, WIKIPEDIA_API_URL)
  4. Deploy. Vercel serves api/index.mjs via vercel.json rewrites. Keep the .mjs extension:
     Vercel does not run .cjs files in api/ as functions and serves them as static files instead.

Option B — Vercel CLI:
  cd apps/integration
  npx vercel --prod

5. CONNECT STB CORE API TO VERCEL
On STB (/mnt/langkah-storage/LangkahBelajar/.env):
  INTEGRATION_URL=https://<your-vercel-domain>
Then run STB with only the core containers (db, api, gateway, tunnel):
  docker compose -f docker-compose.yml -f docker-compose.course.yml --profile public up -d

6. WRITTEN PARTNER AGREEMENT (deck slide 14, point 3)
Recorded 2026-12-10. Partner groups are listed in the course registry (SET H).
Each partner should record the matching NEX entry in its own README.
Call limits were proposed by NEX on 2026-12-10; each partner confirms them in its README.

  Partner        : k02-NusaJejak (Tourism & Culture Exchange)
  Docs           : https://nusajejak.stei.site/api/docs (OpenAPI, ApiKeyAuth scheme)
  Endpoints used : GET /api/partner/destinations (header X-API-Key, per-group key for NEX)
                   GET /api/events (public)
  Data format    : JSON { "items": Destination[] } and { "items": Event[] };
                   NEX reads destination id, name, province, regency, category, summary,
                   overview, narrative, etiquette, coverImageUrl, and event id, title,
                   description, meetingPoint, startAt, status, destination. Unknown fields are ignored;
                   invalid items are dropped by the ACL (logged as acl_rejected).
  Call limit     : Ceiling of 30 requests per minute from NEX (NusaJejak's own 429 applies
                   to auth). NEX calls only when a caregiver opens materials or activities,
                   timeout 2500 ms, at most 1 retry, 429 never retried, Retry-After honored.
  Contact        : NusaJejak group through the SET H course channel;
                   NEX: Ibrahim (18224120), Adham (18224030).

  Partner        : k02-Senandika Sunyi (Tourism & Culture Exchange)
  Docs           : https://senandika-sunyi.stei.site/api/docs
  Endpoints used : GET /api/partner/destinations (header X-API-Key, per-group key for NEX)
  Data format    : JSON list (or { "items": [...] }) of curated Bali destinations; NEX reads
                   slug/id, title/name, category, review/summary, cost, etiquette and
                   coverImageUrl/imageUrl. Used for READING and COUNTING only.
                   Invalid items are dropped by the ACL.
  Call limit     : Ceiling of 30 requests per minute from NEX. NEX calls only when a
                   caregiver opens materials, timeout 2500 ms, no retry, 429 and Retry-After honored.
  Contact        : Senandika Sunyi group through the SET H course channel;
                   NEX: Ibrahim (18224120), Adham (18224030).

  NEX as provider: Both partners may call NEX with a per-group key (scope skills:read).
                   Endpoint      : GET https://nex.stei.site/api/partner/skills (header X-API-Key)
                   Data format   : JSON { "skills": [{ "code": "READING", "maxLevel": 3 }, ...] },
                                   six skill codes only, no child data.
                   Call limit    : 60 requests per minute per key; beyond that 429 RATE_LIMITED
                                   with Retry-After. Partners cache the response for at least 1 hour.
                   Keys          : Issued privately per group; revoked if leaked or after the course.
                   Used by       : k02-Senandika Sunyi (family learning trail, integration/README.txt
                                   in its repository). NusaJejak has been issued its own key.
  Data shared    : None from NEX. Outbound calls carry no child data, only catalog reads.
  Failure policy : A failed partner returns its last good result for up to 60 minutes
                   (CACHE_TTL_MINUTES), otherwise it is skipped. LangkahBelajar keeps serving
                   its own materials and records the error in GET /v1/status.
  Keys           : Stored only as Vercel Secrets (NUSAJEJAK_API_KEY, SENANDIKA_API_KEY),
                   never in this repository.

7. EVIDENCE OF LIVE CALLS (deck slide 14, point 5)
Source: Vercel runtime logs of project langkahbelajar-integration, production, 2026-12-10 (UTC).
Each line is one outbound call written by ProviderClient (event "provider_call").

  04:01:06Z GET /v1/materials  nusajejak       OK            918 ms  (deploy with partner key)
  04:01:06Z GET /v1/materials  wikipedia-id    OK             30 ms  (READING card enrichment)
  04:01:06Z GET /v1/materials  senandika-sunyi OK            906 ms
  04:03:59Z GET /v1/materials  nusajejak       OK            852 ms
  04:03:59Z GET /v1/materials  senandika-sunyi UPSTREAM_ERROR 502    (partner briefly offline)
  04:04:09Z GET /v1/materials  senandika-sunyi OK            369 ms  (partner recovered)

The 04:03-04:04 Senandika 502s show the failure policy at work: the same requests still
returned NusaJejak and LangkahBelajar materials with HTTP 200. NusaJejak calls after the
switch to /partner/destinations succeed, so the NEX key is accepted (a wrong or missing key
returns 401 INVALID_API_KEY).

Reproduce:
  curl https://langkahbelajar-integration.vercel.app/health
  curl -H "x-api-key: <INTEGRATION_API_KEY>" \
       "https://langkahbelajar-integration.vercel.app/v1/materials?skill_code=READING&level=1"
  curl -H "x-api-key: <INTEGRATION_API_KEY>" https://langkahbelajar-integration.vercel.app/v1/status
In the app: open Kenal Budaya; cards marked NusaJejak and Senandika Sunyi come from these calls.
