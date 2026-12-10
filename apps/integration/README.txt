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
