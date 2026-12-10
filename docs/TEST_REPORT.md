# Test Report

**Run date:** 2026-11-22, after the Engklek redesign and built-in audio player
**Environment:** Windows 11, Node.js 24.15.0, PostgreSQL 18.4, Microsoft Edge through Playwright

## Summary

| Check | Command | Result |
|---|---|---|
| Type checking | `npm run typecheck` | **PASS** |
| Linting | `npm run lint` | **PASS** |
| Production build | `npm run build` | **PASS** |
| Domain rules and REST API | `npm test -w @langkahbelajar/api` | **PASS** (51 of 51), see known issue |
| Integration service and ACL | `npm test -w @langkahbelajar/integration` | **PASS** (15 of 15) |
| Browser journeys, desktop and mobile | `npm run test:e2e` | **PASS** (22 of 22) |
| Built-in clip plays on a device with only English voices | Included in E2E, using a silent test clip | **PASS** |
| Built-in clip plays offline through the service worker | Scripted browser check, using a silent test clip | **PASS** |
| Real Indonesian audio | `npm run audio:sync` | **BLOCKED**, 0 of 73 clips supplied |
| Automated accessibility (axe, serious and critical) | Included in E2E, 14 screens at 2 sizes | **PASS** |
| Responsive layout, 23 screen states at 21 sizes from 320px to 2560px, including landscape phones and tablets | Scripted browser emulation, 483 checks | **PASS** |
| Worst-case data at 320px with the largest text | Scripted stress run | **PASS** |
| Production API soak | 2,505 full learning journeys | **PASS**, no server crash |
| Docker images and Compose | `docker compose up` | **NOT RUN** in the original Windows environment. See the Fedora verification below. |
| Real partner provider | | **BLOCKED**, no partner agreed |
| Screen reader and physical devices | Manual | **NOT RUN** |
| Evaluation with educators | Manual | **NOT RUN** |

## STB Compose verification on Fedora

**Run date:** 2026-11-22

**Environment:** Fedora 45 x86-64, Node.js 22, PostgreSQL 18, Chromium, Docker Compose v5.8.0 and rootless Podman 6.1.3.

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run build` | **PASS** |
| `npm test` | **PASS** (51 API and 15 integration tests) |
| `npm run test:e2e` | **PASS** (22 of 22 using Chromium) |
| Compose configuration | **PASS** for the STB stack with and without the public profile, and for the external integration stack |
| Core API image and STB stack | **PASS**. Built `Dockerfile.api` with Podman and started the stack with Docker Compose. Prisma applied the migration. |
| Nginx smoke check | **PASS**. `GET /api/health` returned 200 with `{"status":"ok"}` and `GET /` returned 404. Only the gateway published a port, bound to loopback. |
| Container resource and restart settings | **PASS** for PostgreSQL, the API and the gateway. The tunnel settings were checked in the Compose model. |
| Physical STB, external integration containers and public HTTPS | **NOT RUN**. A physical STB, integration host and assigned Cloudflare tunnel are required for deployment verification. |

## Adham checklist follow-up

| Check | Result |
|---|---|
| Native application checks | **PASS** on Fedora x86-64 using Node.js 22 and a standalone PostgreSQL 18 process. Typecheck, lint, build, 51 API tests, 15 integration tests and 22 Chromium journeys passed. |
| HTTPS-facing settings | **PASS** locally for the configured origin's credentialed preflight, omission of CORS headers for an unlisted origin, and the Secure, HttpOnly and SameSite=Strict cookie attributes. |
| Compose model | **PASS** with and without the public profile, and for the separate integration stack. Verified the bridge, resource limits, health dependencies and loopback port binding. |
| Final container image and runtime | **PASS** with rootless Podman and Docker Compose. The combined Compose build hit the local disk limit. Built the pinned API image separately and started it with `docker compose up -d --no-build --wait`. Recreated the database container against its existing volume to restore its Podman DNS alias after the bridge changed. All three local services became healthy. |
| Final gateway and resources | **PASS**. Nginx config test succeeded, the health route returned HTTP 200, and a body above 32 KiB returned HTTP 413. Podman stats showed the expected live memory limits. |
| Base image platform manifests | **PASS**. Node, PostgreSQL, Nginx and cloudflared publish Linux amd64 and arm64 images. |
| Persistence test | **PASS**. Backed up the database, registered a synthetic caregiver, and retrieved the identical user ID with the existing session after restarting PostgreSQL, the API and Nginx. Repeated the check on the final stack. The named volume was retained. |
| Physical Armbian STB and public HTTPS | **PARTIAL**. See the deployment check below (2026-12-01). |

## Physical STB deployment check

**Run date:** 2026-12-01. Target: Armbian `aarch64` STB at `192.168.137.196`; Docker data and the database volume are on the SanDisk XFS partition.

| Check | Result |
|---|---|
| Existing database and API containers | **PASS**. Both remained healthy; the existing database volume was not removed or reset. |
| Nginx gateway | **PASS**. Running healthy with only `127.0.0.1:8080` published. |
| `GET http://127.0.0.1:8080/api/health` | **PASS**, HTTP 200 `{"status":"ok"}`. |
| `GET http://127.0.0.1:8080/api/docs` | **PASS**, HTTP 200. Static API reference served by the gateway. |
| Database/session persistence | **PASS**. Registered a disposable synthetic caregiver; its database row and existing authenticated session both survived a PostgreSQL container restart. The test account was then removed. |
| `GET https://nex.stei.site/api/docs` | **FAIL**, HTTP 502 with the Cloudflare connector active. The tunnel is Healthy, but the public request does not reach the API. |
| Cloudflare route configuration | **PASS**. `nex.stei.site`, path regex `^/api/.*`, service URL `http://gateway:80`. |
| Tunnel connector | **PASS**. Compose tunnel container is running and the Cloudflare dashboard shows one active, Healthy replica. The separate host `cloudflared` service remains stopped and disabled to avoid a duplicate connector. |
| DNS zone visibility | **BLOCKED**. The signed-in Cloudflare account has no managed zones listed; the `stei.site` DNS record target cannot be inspected or changed from this account. |

The STB's internal system filesystem is nearly full (about 3.7 MiB free after removing archived system journals). The app data and database remain on the external SanDisk volume, which has about 2.9 GiB free. No Docker volumes were pruned or removed. The STB network namespace can reach `gateway:80` and receive HTTP 200, so the remaining 502 is outside that direct origin check; check the assigned hostname's DNS/custom-hostname association with the owner of the `stei.site` zone.

## Known issue

The Vitest process for the core API sometimes dies with a native crash on Windows with Node 24 (exit `0xC0000409` or a segmentation fault). It happened in roughly 1 of 6 to 1 of 18 runs, at a different test each time, and never as an assertion failure. The root cause is not identified.

`apps/api/test/run.mjs` reruns once after a native crash and prints a warning. Real test failures are not retried. The production server did not crash during the soak run.

## Test policy coverage

| Area | Scenario | Result |
|---|---|---|
| Authentication | Valid login succeeds, invalid credentials are rejected | PASS |
| Authentication | Protected routes need a session, expired sessions are rejected | PASS |
| Child data | A caregiver sees only related children | PASS |
| Child data | Another caregiver is denied on all 22 child and session calls | PASS |
| Child data | Diagnosis fields are rejected | PASS |
| Child space | Back button and direct links cannot reach caregiver pages | PASS |
| Child space | A short press does not exit, a 2-second hold does, and a typed alternative works | PASS |
| Sessions | Create, pause, resume, stop, and complete | PASS |
| Sessions | The same `idempotency_key` does not duplicate progress, including 5 concurrent requests | PASS |
| Sessions | State is saved on stop and resumes at the same step | PASS |
| Sessions | Profile changes do not alter a running session | PASS |
| Sessions | Answer rules never reach the client | PASS |
| Practice | Ordering works by tap, drag, and buttons | PASS |
| Practice | Objects can be counted one by one | PASS |
| Practice | A wrong answer offers a gentle retry | PASS |
| Mastery | Two independent sessions trigger a recommendation | PASS |
| Mastery | Two successes in one session count once | PASS |
| Mastery | Success in one skill does not raise another | PASS |
| Mastery | Pauses do not change mastery | PASS |
| Mastery | Caregiver summaries do not change results | PASS |
| Integration | Valid responses are normalized | PASS |
| Integration | Timeouts, 5xx, and rate limits do not crash the app | PASS |
| Integration | Empty data shows a fallback | PASS |
| Integration | Child data is not sent to providers | PASS |
| Offline | Stored materials remain available with the browser offline | PASS |
| Offline | Expired stored items are not served | PASS |

## Reproduce

```powershell
npm run db:start
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```


## STB connection and course tunnel follow-up — 2026-12-07

- SSH to `192.168.137.196` succeeded. STB outbound ping to `1.1.1.1` returned two replies without packet loss.
- Host HTTP port 80 and gateway port 8080 returned HTTP 200 for API documentation. Port 1122 returned a panel redirect; it is not the API origin.
- Cleared downloaded apt package cache, restoring about 76 MiB initially on the full system filesystem. No application data or Docker volumes were removed.
- The original course token belongs to tunnel `71b7cb89-c16f-4ac7-b564-fc043c868810`, account `38acd5975cf4424e1c9b45b1a8129404`. The previously configured personal tunnel is a different tunnel/account. Tokens remain private on the STB.
- Added `docker-compose.course.yml`: the connector shares Nginx's network namespace so the existing course-managed `http://localhost:80` route reaches the gateway. Its memory limit is 128 MiB, CPU limit 0.25, and restart policy is `unless-stopped`. Four HTTP/2 edge connections registered.
- Public `/api/docs` returned HTTP 200 in the browser and in some curl requests, but repeated requests still returned HTTP 502. This is NOT a stable public deployment. During failed requests, the active connector had zero origin request errors and no corresponding new proxied requests; the responsible upstream route/replica has not been confirmed.
- The logged-in personal Cloudflare account cannot open the course tunnel: the dashboard reports that the page may not exist or the account lacks permission. Access to the course account is needed to inspect its replicas and hostname configuration.
- A temporary Quick Tunnel was attempted; its generated hostname returned NXDOMAIN. The temporary container was then stopped and removed.
- Opened an SSH forward on the Fedora laptop: `http://127.0.0.1:18080/api/docs` and `/api/health` both returned HTTP 200. This access depends on the laptop–STB connection and SSH forward.
- Enabled `langkahbelajar-stack.service` for automatic Compose startup with the course override; a full STB reboot was not performed.
- Compose validation passed. Required npm checks were attempted but could not run because `npm` is not installed in the current laptop environment; their previous passing results are historical.


## Latest course origin verification — 2026-12-07

This section records the latest origin configuration; intermittent public-routing errors remain unresolved.

- User-provided class settings confirmed two origins on the STB: `http://localhost:80` for `^/api(/.*)?$`, and `https://localhost:1122` for aaPanel.
- Changed the course connector override from the gateway network namespace to host networking. Both course-managed localhost origins now resolve to the host listeners. Host Nginx forwards the API to the container gateway. No Cloudflare account settings or credentials were changed in this step.
- Public API docs, health, and OpenAPI JSON: an initial nine of nine requests returned HTTP 200. Public docs and aaPanel login were also confirmed in Brave with valid public HTTPS. A later 20-request check using a full browser user agent returned 18 HTTP 200 and two HTTP 502 responses (one docs, one OpenAPI); health and aaPanel each passed five of five. Public availability remains intermittent; do not interpret the initial successful batch as a stability guarantee.
- aaPanel entrance: **PASS**, `https://nex.stei.site/aapanel` returned HTTP 200 with the aaPanel title and password field. Simple curl probes initially returned 404; a browser user agent and the actual browser loaded the login page successfully. The panel's security entrance and authentication remain enabled.
- Restarted the course connector container, then confirmed public access again. API, database, and gateway remained healthy. A full STB reboot has not been performed.
- The class connector remains limited to 128 MiB and 0.25 CPU with `unless-stopped` restart policy. The stack startup unit is enabled.
- The current STB Internet connection depends on the Fedora laptop's Ethernet sharing. Public access requires that connection and the STB to remain running.
- No new npm checks were run for this deployment-only change; checks attempted earlier in this session were blocked because npm is absent on the laptop.


## PPT API documentation completion — 2026-12-07

- Added self-contained Swagger UI 5.18.2 at `/api/docs`, plus `/api/guide`, `/api/openapi.json`, `/api/postman.json`, and `/api/README.pdf?v=20261207`. Vendored UI assets were retrieved from the official npm package with integrity verification; the final HTML embeds the UI assets and contract to avoid partial rendering when a separate asset fetch fails.
- OpenAPI 3.1 structural validation passed. All 38 operations have documented success/error responses; all 13 JSON request bodies include schemas and valid examples. Input schemas were exported from the shared Zod validators. Path, query, cookie, API-key, and idempotency-header parameters are described.
- `scripts/verify-docs-runtime.cjs`: **22/22 PASS** in the actual API container. Covers synthetic registration/login/logout, Secure+HttpOnly cookies, private authorization, skills, child/profile/progress/routine/note responses, password-change status, valid API key, invalid key (401), missing scope (403), and revoked key (401). Only verification-created records were removed.
- **18 observed response samples** validated against their OpenAPI schemas. All documented request examples satisfy their request schemas. No full learning-session journey was rerun in this documentation follow-up.
- Production `COOKIE_SECURE=true` was applied after backing up the existing database to private SanDisk storage. API, database, and gateway are healthy; Nginx config test and Compose validation passed. No database schema change or volume reset was made.
- Swagger was visually inspected in Brave. Its public GET `/health` Try it out returned HTTP 200 with `{"status":"ok"}`. Screenshots are in `docs/screenshots/`.
- README.pdf was regenerated as five A4 pages in Indonesian with plain black text, code in 1x1 tables, group names/NIMs, architecture, endpoints, access instructions, request examples, verification limits, and original-color screenshots. All five rendered pages were visually inspected.
- Registry verification (read-only): k02-NEX already has `https://nex.stei.site/api/docs` at row 37 in Anggota & Jadwal and Mapping. Tracker row 38 lists SET H with k02-NusaJejak and k02-Senandika Sunyi. No spreadsheet edits were made.
- Separate `skills:read` keys for those two groups were created, individually verified HTTP 200, and stored privately outside the repository. No real key is embedded in OpenAPI, Postman, PDF, screenshots, or this report. Keys have not been sent to anyone.
- Final public checks: docs, health, OpenAPI, Postman, and guide returned HTTP 200. The unversioned PDF URL returned HTTP 502 twice; the versioned PDF URL returned HTTP 200 and its SHA-256 matched the local artifact exactly. Intermittent public 502 responses remain an external delivery limitation, and aaPanel's post-login asset failures have not been declared fixed.
- Full npm checks could not run on the laptop because npm is absent. Targeted contract, runtime, browser, Nginx, and deployment checks above were actually executed. Changes are deployed to the STB but are not committed/pushed to GitHub in this follow-up.

## App, Expo Go, and final publication verification — 2026-12-08

This section supersedes the earlier laptop/npm-unavailable status. Node 24.22.3 and npm were restored in a user-local tool directory; no system Node replacement was needed.

| Command / verification | Actual result |
|---|---|
| `npm run typecheck` | Exit 0, including Expo workspace |
| `npm run lint` | Exit 0 |
| `npm test` | Exit 0: 51 API tests and 15 integration tests |
| `npm run build` | Exit 0: API, integration, provider, and web |
| `npm run test:e2e` | Exit 0: 22/22 browser journeys on desktop/mobile viewports using installed Brave |
| `npm run build:stb` | Exit 0: `/api/app/` base path, embedded JS/CSS/icon |
| `expo install --check` in mobile workspace | Dependencies are up to date for SDK 58 |
| Expo public Android manifest | HTTP 200, runtime `exposdk:58.0.0` |
| Expo public Android Metro bundle | HTTP 200, 3,966,485 bytes; requested with `Expo-Platform: android` |
| Production browser journey | Synthetic registration, child creation, session creation/start, and a correct response saved successfully; screenshots show the actual public STB app |
| Compose configuration | Valid, using base + course + demo overrides |
| STB containers | API, DB, gateway, integration, and provider healthy; tunnel running. Limits observed using `docker stats --no-stream` |
| Restart persistence | Entire six-container stack restarted. MD5 of ordered session IDs, session count, and exercise-result count matched before/after; no volumes removed |
| Local health after restart | HTTP 200, `{"status":"ok"}` at `127.0.0.1:8080/api/health` |
| Course document | Eight A4 pages, plain black text, code in 1x1 tables, original-color screenshots, stable web and Expo-launcher QR; rendered pages visually inspected |

The tests use a dedicated `langkahbelajar_verify_20261207_expo` database, not the production database. An overlapping restart interrupted an earlier E2E run and changed the Docker DB address behind its SSH forward. The forward was corrected and the complete E2E suite rerun successfully. No application change was required for that interruption.

The optional `docker-compose.demo.yml` runs the integration adapter (96 MiB, 0.25 CPU) and synthetic provider (64 MiB, 0.25 CPU) on the STB private bridge. No additional ports are published. Total declared limits are 864 MiB and 2 CPU. This supplies demonstration exercises; it is NOT a completed integration with the two assigned groups and is NOT the final Tugas 3 deployment outside the STB.

Expo is a WebView wrapper, not native stack/tab screens or a release APK. Physical phone scanning, on-device speech/accessibility, a signed Android release, real partner integrations and the required video are not verified. `COURSE_CHECKLIST.md` maps these gaps to the deck. The stable PDF QR opens the Expo launcher, so a printed document can follow future Metro sessions without embedding an expired session URL. The direct Expo PNG in the README must be regenerated after restarting Metro.

Public HTTP 502 errors have occurred intermittently in the course-managed route. A successful current sample or browser flow is not a guarantee of continuous availability. STB internet still depends on Fedora Ethernet sharing; Metro is only required for the Expo development entry point, not the web frontend or demo catalog.

Final app-shell correction: the first Node inlining implementation interpreted JavaScript replacement-string tokens (`$&` and related tokens), which the public browser exposed as code text. Replacements now use callbacks, and `build:stb` parses the actual embedded module with Node's syntax checker before writing the HTML. The corrected shell was redeployed and browser execution rechecked. The temporary synthetic account, child, session, and response created for the public browser walkthrough were subsequently removed; existing user data was retained.

Final public sample on 2026-12-08: health, docs, app shell, and Expo launcher returned HTTP 200. Both PDF URLs returned Cloudflare HTTP 502 on the initial requests and a second query-string retry. The same two files returned HTTP 200 directly through the STB gateway. Failed public PDF requests were absent from the gateway log. The local/GitHub PDF artifacts remain available; public PDF delivery must not be reported as passed. An extensionless alias probe returned 404 and was not retained.

Publication review found no Critical issues. The two Important review findings were corrected: clean deployment now requires a frontend build before gateway startup, and the PDF uses the stable Expo launcher QR. Staged-file comparison found zero matches for the actual STB database password, integration key, or tunnel token; private environment files are ignored. `.env` has no recorded Git history.


## Duplicate connector root cause — 2026-12-08

Further local inspection identified Fedora PID 1440, `/usr/bin/cloudflared`, managed by enabled system `cloudflared.service`. Its journal identifies the same class tunnel (`71b7cb89-c16f-4ac7-b564-fc043c868810`). The laptop has no listener on 80/1122. Journal entries exactly match the failed public requests for `/api/README.pdf`, `/api/testing.pdf`, and `/api/health`, with `dial tcp [::1]:80: connect: connection refused`. This establishes a duplicate laptop connector as the source of those 502 responses; the earlier suspected external-replica explanation is superseded by this evidence.

Stopping/disabling that system unit was attempted, but Fedora administrator authentication was unavailable and the request timed out. The user was asked to run `sudo systemctl disable --now cloudflared` locally and enter the laptop password in the terminal. At this point the duplicate was still active/enabled; the fix cannot be marked complete before its state and public requests are reverified. The STB connector remains running and healthy at its origin.


## Indonesian audio completion — 2026-12-09

Root cause: the local and deployed manifests both had total=73 and an empty clips object. Existing browser tests mocked a WAV and therefore did not catch the absent production pack. Added a real-MP3 regression: before supplying assets it failed because no audio playback started. The new audio:verify gate also rejected the empty manifest.

Supplied all 73 existing script phrases as synthetic id-ID-GadisNeural MP3s, rate -15%, generated from the CSV read_as column using edge-tts 7.4.2 on the development machine. No child/user data was sent to the generator. Playback uses static app assets; this introduces no runtime TTS service dependency. Provenance records source/configuration fingerprints and actual generation date; changed voice/settings/source reuse is rejected before old files can be mislabeled.

- All 73 MP3s decode without errors: total 307.15 seconds and 1,842,912 bytes. Manifest cache hashes and CSV coverage match.
- npm run typecheck: PASS. npm run lint: PASS.
- npm test: PASS, audio pack integrity plus 51 API and 15 integration tests.
- npm run build and npm run build:stb: PASS.
- npm run test:e2e: 26/26 PASS, including actual shipped-MP3 playback with no device voices and cached-MP3 playback after the browser goes offline, on desktop and mobile viewports. Separate empty-manifest fixtures retain device-voice fallback/error coverage.
- Advanced the service-worker cache to v3 so existing installations fetch and cache the new pack.
- Generation resume with changed voice: rejected as expected. Matching settings resume retained existing audio and its initial date.

The audio is synthetic speech. Automated decoding/playback does not establish pronunciation or educational suitability; human listening and physical-device/WebView checks are not claimed.

Production verification: deployed manifest reports 73/73. All 73 public MP3 URLs returned HTTP 200, audio/mpeg, and the expected SHA-1 content version. The public demo session was opened and Dengar instruksi clicked without the missing-audio warning. This is separate from the automated actual-playback checks; human hearing/physical phone testing remains unclaimed.


## Partner ACL Integration & Live STB Deployment — 2026-12-09

- **Code changes:** Added partner ACL adapters in `apps/integration/src/partners.ts` and wired optional partner clients (`nusajejak`, `senandika-sunyi`, `wikipedia-id`) in `apps/integration/src/app.ts`, `apps/integration/src/server.ts`, `apps/integration/src/provider-client.ts`, `docker-compose.demo.yml`, `docker-compose.integration.yml`, and `docker-compose.course.yml`.
- **Automated checks (Node 22 container):**
  - `npm run typecheck` (all 6 workspaces): PASS
  - `npm run lint` (`eslint .`): PASS
  - `npm test -w @langkahbelajar/integration`: 17/17 PASS (including NusaJejak, Wikipedia ID enrichment, Senandika Sunyi ACL, and offline graceful-degradation tests)
  - `npm run build -w @langkahbelajar/integration`: PASS (`dist/server.cjs`)
- **Live STB verification (`https://nex.stei.site/api` with synthetic `@example.test` account):**
  - `GET /api/health`: `200 OK`
  - `GET /api/materials?skill=READING&level=1`: `200 OK`, `source: "live"`, `degraded: false`, `11` materials including 8 live NusaJejak visual/text cultural cards enriched with Wikipedia Indonesia summaries.
  - `GET /api/activities?skill=INSTRUCTIONS&level=2`: `200 OK`, includes live NusaJejak etiquette ordering activities (`Kampung Adat Wae Rebo`, `Kampung Naga`).
  - `GET /api/activities?skill=ENGAGEMENT&level=1`: `200 OK`, includes live NusaJejak published events (`Lokakarya Tari Bali`, `Lokakarya Perak Kotagede`).
  - `GET /api/integrations/status`: `reachable: true`, `nusajejak` (`OK`), `wikipedia-id` (`OK`), `senandika-sunyi` (`UPSTREAM_ERROR` — partner Cloudflare tunnel currently 1033, degraded gracefully without failing requests), `storedItems: { materials: 12, activities: 14 }`.
- **Note:** Full `npm test` (core API DB tests) and `npm run test:e2e` were not re-run in this pass because only `apps/integration` and compose files were modified; run full suite before final submission.

- **Senandika Sunyi sync (`senandika-sunyi.stei.site`) & Vercel bundle verification — 2026-12-09:**
  - Updated `SENANDIKA_API_URL` default to `https://senandika-sunyi.stei.site/api` (uses `GET /partner/destinations` when `SENANDIKA_API_KEY` is set, otherwise public `GET /destinations`), aligned ACL fields (`review`, `cost`, `access`, `etiquette`, `slug`, `title`, `category`), and ignored `apps/integration/api/**` in `eslint.config.mjs`.
  - `npm run typecheck`, `npm run lint`, `npm test -w @langkahbelajar/integration` (17/17), and `npm run build -w @langkahbelajar/integration`: PASS.
  - Standalone Vercel bundle (`apps/integration/api/index.cjs`, `VERCEL=1`) live smoke test:
    - `GET /v1/materials?skill_code=READING&level=1`: `live`, 14 items (base + NusaJejak + Wikipedia ID + Senandika Sunyi: `demo-jalur-sawah`, `demo-pasar-pagi`, `demo-rumah-tenun`).
    - `GET /v1/activities?skill_code=COUNTING&level=1`: `live`, 5 items (base + Senandika Sunyi counting activities).
    - `GET /v1/status`: `nusajejak` (`OK`), `senandika-sunyi` (`OK`), `wikipedia-id` (`OK`).

- **Live STB → Vercel cutover (`https://nex.stei.site/api` → `https://langkahbelajar-integration.vercel.app`) — 2026-12-09:**
  - Updated STB `.env` (`INTEGRATION_URL=https://langkahbelajar-integration.vercel.app`) and `docker-compose.course.yml` (core-only STB stack: `db`, `api`, `gateway`, `tunnel`; removed `integration` and `provider-sim` from STB).
  - Live end-to-end check on `https://nex.stei.site/api`:
    - `GET /api/health`: `200 OK`
    - `GET /api/materials?skill=READING&level=1`: `200 OK`, `source: "live"`, `degraded: false`, `14` materials (base + NusaJejak + Wikipedia ID + Senandika Sunyi).
    - `GET /api/activities?skill=COUNTING&level=1`: `200 OK`, `source: "live"`, `5` activities (base + Senandika Sunyi).
    - `GET /api/activities?skill=INSTRUCTIONS&level=2`: `200 OK`, `source: "live"`, `4` activities (base + NusaJejak).
    - `GET /api/integrations/status`: `reachable: true`, `nusajejak` (`OK`), `senandika-sunyi` (`OK`), `wikipedia-id` (`OK`), `storedItems: { materials: 16, activities: 18 }`.

- **Native mobile app and bearer token login — 2026-12-09:**
  - API: login and register return the session token in the body only when the client sends `X-Client: mobile`; `requireAuth` accepts `Authorization: Bearer <token>`. Browsers still receive only the httpOnly cookie. New API test covers token issue, use, wrong token, and logout.
  - Mobile (`apps/mobile`): Expo SDK 58 native app with an auth stack, a main stack, and four bottom tabs; `src/services/ApiService.js`; secure token storage; native child practice session.
  - React is a single 19.3.0 copy for both the web and mobile apps, which React Native 0.88.2 requires; a second copy had stopped the web app from rendering during the first e2e attempt.
  - `npm run typecheck`: PASS.
  - `npm run lint`: PASS.
  - `npm test`: PASS. API 52/52, integration 17/17, mobile Jest 20/20 (ApiService token, timeout, network, 401 handling, idempotency key; form validation; partner detection; counting pictures; LoginScreen render tests), plus the remaining workspaces.
  - `npm run build`: PASS.
  - `npm run test:e2e`: PASS (26/26).
  - `npx expo export --platform android`: PASS, Hermes bundle produced.
  - Not run: the app on a physical device or emulator, the EAS release build, and the mobile app against the live STB. The live STB needs the API change deployed before mobile login works there.

- **STB Core API Bearer auth deploy & PDF refresh — 2026-12-10:**
  - Deployed commit `5dcb7a5` (`apps/api` Bearer token support for `X-Client: mobile`) to `langkahbelajar-api-1` on STB.
  - Verified live on `https://nex.stei.site/api`:
    - `POST /api/auth/register` with `X-Client: mobile`: `201 Created`, returns `token` in body.
    - `GET /api/auth/me` with `Authorization: Bearer <token>`: `200 OK`.
    - `GET /api/materials?skill=READING&level=1` with `Authorization: Bearer <token>`: `200 OK`, `source: "live"`, `14` materials (base + NusaJejak + Wikipedia ID + Senandika Sunyi).
  - Regenerated `README.pdf`, `docs/README_ID.md`, and `docs/Laporan_Testing.pdf` and synced both PDFs to STB.

- **Android Release APK (EAS Build) — 2026-12-10:**
  - `npm test -w @langkahbelajar/mobile` (Jest): 3/3 suites, 20/20 tests PASS.
  - Linked Expo project `@ibrahimstei/langkahbelajar-nex` (`264053f5-ada7-4c91-917c-6b5ac5f6ca9c`) and built Android APK via `eas build --platform android --profile release-apk` (build ID `773385c2-fcba-458d-a70f-292244584fea`).
  - Downloaded `Aplikasi_Release.apk` (`78,736,295` bytes) targeting `https://nex.stei.site/api`.

- **NusaJejak partner endpoint — 2026-12-10:**
  - NusaJejak issued NEX a per-group key and opened `GET /api/partner/destinations` (security scheme `ApiKeyAuth`, header `X-API-Key`; same `{ items: Destination[] }` shape as the public catalog). Without a key it returns `401 INVALID_API_KEY`.
  - The integration service now reads destinations from `partner/destinations` with `X-API-Key` when `NUSAJEJAK_API_KEY` is set, and from the public `destinations` otherwise. `GET /events` stays public. The key is stored only as a Vercel Secret.
  - New integration test: a configured NusaJejak key routes destination reads to `partner/destinations` and sends the key.
  - `npm run typecheck`: PASS. `npm run lint`: PASS. `npm run build`: PASS.
  - `npm test`: PASS. API 52/52, integration 18/18, mobile Jest 20/20.
  - `npm run test:e2e`: PASS (26/26).
  - The first `npm test` and `npm run test:e2e` attempts failed only because the project-local PostgreSQL on port 55432 was stopped; `npm run db:start` fixed it.

- **Partner agreement, evidence, and testing PDF — 2026-12-10:**
  - `apps/integration/README.txt` now has section 6, the written partner agreement (deck slide 14, point 3): endpoints, data format, call limits, contacts, and failure policy for NusaJejak and Senandika Sunyi.
  - Section 7 records live call evidence (slide 14, point 5) from Vercel runtime logs. NusaJejak `/partner/destinations` returns OK with the NEX key. A brief Senandika 502 was absorbed while the same requests still returned HTTP 200.
  - `scripts/build-testing-pdf.py` now also runs on Windows (Times New Roman fallback). It adds a 15-row functional test table and updates the counts. `docs/Laporan_Testing.pdf` was regenerated (2 pages).
  - `npm run typecheck`: PASS. `npm run lint`: PASS. `npm run build`: PASS.
  - `npm test`: PASS. API 52/52, integration 18/18, mobile Jest 20/20.
  - `npm run test:e2e`: PASS (26/26).
  - Not done here: the STB copy at `https://nex.stei.site/api/testing.pdf` still serves the previous PDF until it is synced to the STB.

- **Partner images on Android — 2026-12-10:**
  - Symptom: NusaJejak picture cards were blank in the Android app but showed on the web.
  - Cause: Wikimedia answers `403` to React Native's default `okhttp` User-Agent and to an empty one, and `200` when the app names itself. Checked with curl on a `thumb.wikimedia.org` image.
  - Fix: `materialImage()` in `apps/mobile/src/materialText.ts` sends `User-Agent: LangkahBelajar/1.0 (id.nex.langkahbelajar)`. `CultureScreen` and `MaterialDetailScreen` use it. One new Jest test.
  - `npm run typecheck`: PASS. `npm run lint`: PASS. `npm run build`: PASS.
  - `npm test`: PASS. API 52/52, integration 18/18, mobile Jest 21/21.
  - `npm run test:e2e`: PASS (26/26).
  - Not yet confirmed on a device. The installed `Aplikasi_Release.apk` needs a new EAS build to include this fix; Expo Go picks it up on reload.

- **Nginx `/api` & `/api/docs` routing for partner checks (NusaJejak & Senandika Sunyi) — 2026-12-10:**
  - Updated `deploy/nginx.conf` so `GET /api` and `GET /api/` redirect browser requests (`Accept: text/html`) to `/api/app/` and return `200 OK` JSON API metadata to API/CLI clients, and `GET /api/docs` / `/api/docs/` redirect to `/api/app/` (Swagger UI moved to `/api/swagger`).
  - No TypeScript/JavaScript source files were modified; `npm` is not installed on this Fedora host, so the Node test suite was not re-run here.
  - Deployed to STB host Nginx (`/etc/nginx/conf.d/langkahbelajar.conf`), `nginx -t` passed and reloaded. Live checks verified: `https://nex.stei.site/api` returns `200` JSON (API) and `302 -> https://nex.stei.site/api/app/` (browser); `https://nex.stei.site/api/docs` and `/api/docs/` return `302 -> https://nex.stei.site/api/app/`; `https://nex.stei.site/api/swagger` returns `200` `text/html`; `https://nex.stei.site/api/partner/skills` returns `401 INVALID_API_KEY` JSON without key (ready for NusaJejak's `X-API-Key`).

- **Android Release APK rebuild (Wikimedia image fix, commit `99fd7b2`) — 2026-12-10:**
  - Pre-build verification on commit `99fd7b2`:
    - `npm run typecheck`: PASS.
    - `npm run lint`: PASS.
    - `npm run build`: PASS.
    - `npm test`: PASS. Audio 73/73, API 52/52, integration 18/18, mobile Jest 21/21.
    - `npm run test:e2e`: PASS (26/26).
  - Built Android APK via `eas build --platform android --profile release-apk` under `@ibrahimstei/langkahbelajar-nex` (`264053f5-ada7-4c91-917c-6b5ac5f6ca9c`), build ID `135de38e-542b-4de4-a509-c3ffffd455a2`.
  - Downloaded locally as `Aplikasi_Release.apk` (`78,736,487` bytes, gitignored; `sha256: f7ce6ba9f8d7908bfd8e5fb0449986493f50e5e9d2c5bf93bdcf1ed020ab0790`).
  - Public STB tunnel probe: `GET https://nex.stei.site/api/health` returned `200 OK` on 5/5 requests (~133–177 ms).
  - Pending: physical Android device verification (Kenal Budaya NusaJejak images, Materi image detail, and Berhitung Senandika Sunyi cards) and syncing the updated `docs/Laporan_Testing.pdf` (`97,438` bytes) to the STB.

- **Partner content on mobile: voice, cards, and event steps — 2026-12-10:**
  - Voice: partner texts (NusaJejak, Senandika Sunyi) have no pre-generated clip. They now fall back to the device's Indonesian voice via `expo-speech` (`~58.0.4`). `pickIndonesianVoice()` in `apps/mobile/src/voice.ts` prefers an on-device voice over a network voice, accepts the legacy Android `in` code, and returns null instead of falling back to another language. In that case the material screen tells the caregiver to read aloud.
  - Cards: Kenal Budaya text cards show a 3-line preview of their text. Partner pictures use a `PartnerImage` component that shows "Gambar belum bisa dimuat." instead of an empty box when loading fails.
  - Event steps: the NusaJejak event activity is now three steps: listen to the event info, the place, date, and description, then tell one thing the child likes. Its version is bumped to `2` because the core stores activities by id and version.
  - `npm run typecheck`: PASS. `npm run lint`: PASS. `npm run build`: PASS.
  - `npm test`: PASS. API 52/52, integration 18/18, mobile Jest 23/23.
  - `npm run test:e2e`: PASS (26/26).
  - Not verified on a device yet: the STB was down (Cloudflare 1033) and the tablet was not connected. The voice and card changes need a new EAS APK build because `expo-speech` is a native module. The event step change ships with the Vercel deploy.

- **School partnership stage 1: shared caregiving, dashboard, period report — 2026-12-10:**
  - API: `GET /children/:id/caregivers` (no emails), `DELETE /children/:id/caregivers/:caregiverId` (owner removes others, others may only leave, the owner keeps access with `409 OWNER_ACCESS_REQUIRED`), `GET /dashboard` (every accompanied child with sessions in the last 7 days, last session, and skill stages), and `GET /children/:id/report?from&to` (default last 30 days, at most one year, Asia/Jakarta days). OpenAPI, Postman, Swagger HTML, `API_SPEC.md`, and README updated.
  - Web: the child list becomes a dashboard with "Siap naik tahap" and "Belum latihan minggu ini" tags; Profil shows who accompanies the child, with revoke and leave; Progres links to a printable report ("Cetak atau simpan PDF").
  - Android: the child cards show the same weekly summary and tags; a new Pendamping screen lists, shares, revokes, and leaves.
  - `npm run typecheck`: PASS. `npm run lint`: PASS. `npm run build`: PASS.
  - `npm test`: PASS. API 55/55 (3 new: caregiver list and revoke rules, dashboard, report periods and validation; the access test now also covers the 3 new child routes), integration 18/18, mobile Jest 23/23.
  - `npm run test:e2e`: first run 27/28. axe flagged `scrollable-region-focusable` on the report table at phone width; the table region is now focusable and labelled. Rerun: PASS (28/28), including new dashboard and report journeys and report checks for accessibility and screen fit.
  - Print: the first PDF cut off the last table column; print CSS now lets the table fit A4. Example output: `docs/screenshots/school-report-example.pdf`. Screenshots: `docs/screenshots/school-*.png` (synthetic data).
  - Not verified: the Android screens on a device (no device connected, STB down with Cloudflare 1033); they need a new APK build. The print CSS change came after the 28/28 run and affects print media only.

- **Partner call limit on `GET /partner/skills` — 2026-12-10:**
  - API: each partner key may make 60 requests per minute (`PARTNER_RATE_LIMIT_PER_MINUTE`, counted per key after it is validated); beyond that the API returns `429 RATE_LIMITED` with `Retry-After`. OpenAPI (429 response), Swagger HTML, `API_SPEC.md`, README, `README.pdf`, and `apps/integration/README.txt` section 6 record the limits: 60 per minute per key into NEX, a ceiling of 30 per minute from NEX to each partner. The limits are proposed by NEX and await confirmation in the partners' READMEs.
  - `npm run typecheck`: PASS. `npm run lint`: PASS. `npm run build`: PASS.
  - `npm test`: PASS. Audio 73/73, API 56/56 (1 new: the 61st request in a minute gets 429 with `Retry-After`), integration 18/18, mobile Jest 23/23. The API test process crashed natively on Windows (exit `0xC0000409`) in the first full run and once in the second; the built-in rerun then passed. Not a test failure.
  - `npm run test:e2e`: PASS (28/28).
  - Deployed to the STB the same day (see next entry).

- **STB redeploy of `737f1e6` — 2026-12-10:**
  - Cause of the earlier Cloudflare 1033: the STB Wi-Fi ("2510 Indekost STB") sat behind a captive portal whose login had expired, so the tunnel could not connect. The STB now uses a phone hotspot; it must stay on a network with direct internet.
  - `/mnt/langkah-storage/LangkahBelajar` was a plain copy. It is now a git checkout of `origin/main` at `737f1e6`; `.env`, `deploy/demo-build/`, and the database volume were untouched. A backup of the old folder is at `/mnt/langkah-storage/backup-LangkahBelajar-2026-12-10-1637.tgz`.
  - A full `docker compose build api` failed on the STB (`npm ci`: "Exit handler never called", low memory). Dependencies and the Prisma schema had not changed, so the API image was rebuilt by copying the laptop-built `apps/api/dist/server.cjs` onto the previous image (kept as `langkahbelajar-api:before-737f1e6` for rollback). The web app (`npm run build:stb`) was built on the laptop and copied to `apps/web/dist`.
  - The service also loaded `docker-compose.demo.yml`, which pointed the API at `http://integration:4100`. With the API on host networking that name does not resolve, so `/integrations/status` had reported `UNREACHABLE` since at least 07:18 UTC and the app served 50 stored materials. The stack now runs only `docker-compose.yml` and `docker-compose.course.yml` (4 containers: `db`, `api`, `gateway`, `tunnel`); the API uses `INTEGRATION_URL` from `.env` (Vercel). `langkahbelajar-stack.service` was updated the same way (old unit kept as `.bak`).
  - Live checks from a laptop: `/api/health`, `/api/app/`, `/api/README.pdf` (13 pages, with the business section), `/api/testing.pdf`, `/api/openapi.json` (42 operations, 429 on `/partner/skills`), and `/api/swagger` return 200; `/api/partner/skills` without a key returns 401. A synthetic `@example.test` account got 200 from `/dashboard`, `/children/:id/report`, and `/children/:id/caregivers`. `/integrations/status` reports `reachable: true`; materials and activities return `source: live`, `degraded: false`.
  - Not verified: partner content. `nusajejak.stei.site` and `senandika-sunyi.stei.site` both returned 530 at the time, so the ACL skipped them and served LangkahBelajar's own items. The partner rate limit was not exercised live (no partner key used).

- **Android Release APK `v1.0.2` build and physical device verification — 2026-12-10:**
  - Updated `apps/mobile/app.json` to `"version": "1.0.2"` and `"versionCode": 3` on top of commit `60688e1`.
  - Built Android APK via `eas build -p android --profile release-apk` under `@ibrahimstei/langkahbelajar-nex` (`264053f5-ada7-4c91-917c-6b5ac5f6ca9c`), build ID `2b7d670a-faa9-4e0a-9f05-103d05ffc89e`, signed with the existing Expo remote keystore (`1ucinPNmCE`).
  - Downloaded locally as `Aplikasi_Release.apk` (`78,750,903` bytes, gitignored; `sha256: b2c5ba6ac084045b0e986c5fd92d5c81f410cfe291e9f9d5a439b9e849decf91`) and published to GitHub Release `v1.0.2` (Latest) alongside `README.pdf` and `docs/Laporan_Testing.pdf`.
  - Physical Android device verification (all checks **PASS**, synthetic `@example.test` accounts):
    - Upgrade install over `v1.0.1` without uninstalling: PASS.
    - Registration, login, adding a child, and completing a learning session: PASS.
    - Materials and activities display: PASS (partner servers NusaJejak and Senandika Sunyi were returning HTTP 530 at test time, so LangkahBelajar's own catalog displayed via graceful fallback).
    - Spoken text playback: PASS.
    - Multi-child dashboard (`Anak` tab with multiple child cards): PASS.
    - Caregiver invite with `Guru` role: PASS (invited account saw the child labeled `Guru`).
    - Period report: PASS (verified via web app `Progres > Buat laporan periode`; report generation is web-only).
    - `Buka aplikasi web` button in the `Akun` tab (`https://nex.stei.site/api/app/`): PASS.
  - Local automated checks (Fedora, Node.js 26.12.1): `npm run typecheck` PASS, `npm run lint` PASS, `npm run build` PASS, `npm run audio:verify` PASS (73/73), `npm test -w @langkahbelajar/integration` PASS (18/18), `npm test -w @langkahbelajar/mobile` PASS (23/23). Core API DB tests and Playwright E2E were not re-run on this host because local PostgreSQL (`initdb` / port `55432`) is not installed; no API or web source changed since the passing run on `60688e1` (API 56/56, E2E 28/28).
