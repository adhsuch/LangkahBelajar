# LangkahBelajar

A stepwise learning companion for elementary school children with ADHD, dyslexia, and autism. Children practice reading, writing, counting, following instructions, engagement, and routines. A parent or teacher sets targets and reviews progress.

Built for II3140 (PAWM) and II3160 (TST) by Ibrahim Ferizarizqi Permana (18224120) and Adham Sachadeva Purwadi (18224030).

> LangkahBelajar is a learning-support design that still needs evaluation with educators. It is not a diagnostic tool and does not replace therapy. Use synthetic data only.


## Dokumen untuk penilai

| Dokumen | Isi | Tautan |
|---|---|---|
| **README.pdf** (dokumen utama Tugas 2) | Konteks bisnis, arsitektur, cara akses, daftar endpoint, contoh request, integrasi, screenshot | [README.pdf](README.pdf) · [versi online](https://nex.stei.site/api/README.pdf) |
| **Laporan_Testing.pdf** | Hasil pengujian otomatis dan tabel uji fungsional | [docs/Laporan_Testing.pdf](docs/Laporan_Testing.pdf) · [versi online](https://nex.stei.site/api/testing.pdf) |
| **APK Android** | Aplikasi React Native (Expo) versi rilis | [GitHub Releases](https://github.com/adhsuch/LangkahBelajar/releases/latest) |
| **README integrasi** (Tugas 3) | Layanan integrasi di Vercel dan kesepakatan dengan kelompok mitra | [apps/integration/README.txt](apps/integration/README.txt) |
| **Dokumentasi API** | Swagger UI, kontrak OpenAPI, koleksi Postman | [Swagger](https://nex.stei.site/api/docs) · [OpenAPI](https://nex.stei.site/api/openapi.json) · [Postman](https://nex.stei.site/api/postman.json) |
| **Aplikasi web** | Versi web yang bisa langsung dicoba | [nex.stei.site/api/app](https://nex.stei.site/api/app/) |

Folder `docs/` lainnya berisi dokumen teknis pengembangan dan berkas yang dipakai server (Swagger, QR, screenshot).

## Langsung gunakan aplikasi

**Kelompok NEX — K02**<br>
Ibrahim Ferizarizqi Permana — 18224120<br>
Adham Sachadeva Purwadi — 18224030

Buka **[LangkahBelajar](https://nex.stei.site/api/app/)** dari ponsel atau pindai QR berikut. Aplikasi web bisa langsung digunakan tanpa menginstal alat pengembangan.

[![Pindai untuk membuka aplikasi LangkahBelajar](docs/qr/langkahbelajar-web.png)](https://nex.stei.site/api/app/)

1. Buka aplikasi, pilih **Daftar**, lalu isi nama pendamping, email, dan password minimal 10 karakter. Untuk demonstrasi, gunakan email unik `@example.test` dan data anak sintetis.
2. Masuk dengan akun tersebut, lalu tambahkan profil anak dan atur kebutuhan belajarnya.
3. Buka profil anak. Pilih **Mulai sesi belajar**, tentukan latihan, kemudian ikuti petunjuk di layar. Pendamping mencatat hasil dan bantuan yang diberikan.
4. Buka **Progres** untuk meninjau perkembangan, **Materi** untuk katalog latihan, dan **Profil** untuk pengaturan. Materi yang disimpan dapat dibuka offline; login dan penyimpanan hasil perlu internet.
5. Di browser ponsel, gunakan **Tambahkan ke layar utama/Install app** jika ingin pintasan seperti aplikasi.

Katalog materi dan aktivitas kini terhubung live ke layanan integrasi di luar STB (`https://langkahbelajar-integration.vercel.app`) yang mengonsumsi API nyata **k02-NusaJejak** (`https://nusajejak.stei.site/api`), **k02-Senandika Sunyi** (`https://senandika-sunyi.stei.site/api`), dan **Wikipedia Indonesia** melalui ACL, cache, dan fallback aman. STB hanya menjalankan 4 kontainer inti (`db`, `api`, `gateway`, `tunnel`); STB dan hotspot Wi-Fi harus tetap menyala.

### Jalankan melalui Expo Go

Pasang Expo Go yang mendukung **SDK 58**. Di Android gunakan **Scan QR code** di Expo Go; di iPhone pindai lewat Kamera dan buka di Expo Go. Pindai QR sesi berikut dari layar laptop:

[![QR sesi pengembangan Expo Go](docs/qr/langkahbelajar-expo-go.png)](https://nex.stei.site/api/expo-go)

URL sesi aktif (diperbarui 10 Desember 2026, membutuhkan tunnel Metro aktif): `exps://c-ibrahimstei-fs3i2p-mxgzboaqryujkl0z.on.expo.app`

[Buka halaman peluncur Expo Go](https://nex.stei.site/api/expo-go) jika membaca dari ponsel. `apps/mobile` adalah aplikasi **React Native (Expo SDK 58) native** dengan auth stack, 4 tab (*Anak, Kenal Budaya, Progres, Akun*), validasi form Zod, `ApiService.js` (Bearer token + `expo-secure-store`), dan 20 unit test Jest. Build `Aplikasi_Release.apk` disiapkan di `apps/mobile/eas.json` (profil `release-apk`).

Untuk operator yang memulai ulang sesi Expo:

```sh
npm ci
npm run mobile:tunnel
# Terminal kedua setelah tunnel siap:
npm run qr
```

Unggah kembali `docs/expo-go.html`, `docs/expo-session.json`, dan `docs/qr/` ke direktori proyek di STB, lalu commit perubahan QR agar README mengikuti sesi baru. Jangan gunakan URL Metro lokal sebagai QR publik. `npm run build:stb` membangun frontend dengan base path `/api/app/` dan menyatukan JavaScript/CSS ke shell HTML.

Status setiap deliverable tugas dan pekerjaan yang masih tersisa tercantum pada [checklist tugas](docs/COURSE_CHECKLIST.md).

## Course API documentation

- Interactive Swagger UI: https://nex.stei.site/api/docs
- OpenAPI contract: https://nex.stei.site/api/openapi.json
- Postman collection: https://nex.stei.site/api/postman.json
- Access guide: https://nex.stei.site/api/guide
- External integration service (Tugas 3, Vercel): https://langkahbelajar-integration.vercel.app (see [apps/integration/README.txt](apps/integration/README.txt))
- Indonesian course document with screenshots: [README.pdf](README.pdf), also available at https://nex.stei.site/api/README.pdf
- Indonesian testing report: [docs/Laporan_Testing.pdf](docs/Laporan_Testing.pdf), also available at https://nex.stei.site/api/testing.pdf

The contract describes all 42 API operations, including request schemas, response schemas, path/query/header parameters, errors, and authentication (browser cookie + mobile `X-Client: mobile` Bearer token). Partners request an individual `skills:read` key privately from NEX. Synthetic demo accounts use self-registration; no real key or shared password is published.

The class Registry was verified on 2026-12-07: k02-NEX points to `/api/docs` in Anggota & Jadwal and Mapping (SET H with k02-NusaJejak and k02-Senandika Sunyi). Live cross-group integration with both SET H partners and Wikipedia Indonesia via Vercel was verified on 2026-12-10 (`GET /api/integrations/status` reports `nusajejak`, `senandika-sunyi`, and `wikipedia-id` OK).

## Run locally

Requires Node.js 22 or newer and PostgreSQL binaries (version 18 is detected automatically on Windows). Docker is not needed for local development.

```powershell
npm install
npm run setup
npm run dev
```

Open <http://127.0.0.1:5173> and register a caregiver account.

`npm run setup` creates the `.env` files, starts a project-local PostgreSQL cluster on port 55432, applies migrations, and seeds reference data. It does not touch any other PostgreSQL server on the machine. After a restart, run `npm run db:start` before `npm run dev`.

To add the synthetic demo caregiver (`pendamping.contoh@example.test`), choose a password and seed again:

```powershell
$env:SEED_DEMO_PASSWORD = "choose-a-demo-password"; npm run db:seed
```

## Services

| Service | Port | Deployed |
|---|---|---|
| Web app / Expo WebView | 5173 dev; `/api/app/` production | Static frontend on the STB |
| Core API (`apps/api`) | 4000 | STB |
| PostgreSQL | 55432 locally | STB |
| Integration service (`apps/integration`) | 4100 private | STB demo override |
| Simulated providers (`apps/provider-sim`) | 4200 private | STB demo override; synthetic catalog |

## Quality checks

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

`npm run test:e2e` needs a fresh `npm run build`. It uses Microsoft Edge by default. Set `E2E_BROWSER_CHANNEL=chrome` to use Chrome.

## STB architecture

`HTTPS client → Cloudflare Tunnel → Nginx gateway → Core API → PostgreSQL`

The Armbian STB runs PostgreSQL, the core API, Nginx, and the Cloudflare connector on a private Compose bridge. The connector makes an outbound connection, so the router needs no port forwarding. The database uses the `db-data` volume and has no published port. The static frontend is served at `/api/app/` on the same HTTPS origin as the API. The optional `docker-compose.demo.yml` runs the integration adapter and synthetic catalog on the private bridge, without published ports. All six container limits total 864 MiB and 2 CPU; real partner adapters still need to be configured and verified.

## Deploy with Docker

**Build the frontend before creating the gateway.** A fresh clone has no `apps/web/dist` because build output is intentionally ignored. On a development machine with Node.js 22+ run `npm ci` and `npm run build:stb`; if building away from the STB, copy the complete `apps/web/dist/` directory to the same project path on the STB before Compose startup. The gateway serves that directory from a read-only mount. Without it, `/api/app/` cannot load.

Confirm the architecture and available memory on the STB:

```sh
uname -m
free -h
df -h
docker compose version
```

Use a 64-bit Armbian host (`aarch64` or `x86_64`). The four container limits total 704 MiB and 1.5 CPU. Allow additional memory for Armbian, Docker, and temporary build usage.

On each host, create a private `.env` from `.env.example` with `umask 077`. For an existing installation, keep its database password and volume, and migrate values from `.env.docker` into `.env`. Set these values locally:

| Variable | Value |
|---|---|
| `POSTGRES_PASSWORD` | Existing database password, or a new URL-safe random password for a new stack |
| `INTEGRATION_URL` | URL of the integration service, reachable from the STB |
| `INTEGRATION_API_KEY` | Same strong key on the core and integration hosts |
| `TUNNEL_TOKEN` | Connector token from the group's Cloudflare dashboard, required for public deployment |
| `COOKIE_SECURE` | `false` for local HTTP testing, `true` for public HTTPS |
| `TRUST_PROXY_HOPS` | `1`, for the Nginx hop in this Compose stack |
| `WEB_ORIGIN` | Optional exact HTTPS origin of a same-site browser frontend |

For browser sessions, prefer a same-origin API proxy. An allowlisted HTTPS origin can send credentialed requests across origins within the same site. Use `credentials: "include"` in that frontend. Session cookies are `SameSite=Strict`, so an unrelated website needs its own same-origin API proxy for cookie sessions.

On the integration host outside the STB:

```sh
docker compose -f docker-compose.integration.yml up -d --build
```

On the STB, back up existing data before updating a stack with a database. Keep the dump on private storage.

```sh
umask 077
docker compose exec -T db pg_dump -Fc -U langkah -d langkahbelajar > langkahbelajar.dump
test -s langkahbelajar.dump
docker compose exec -T db pg_restore --list < langkahbelajar.dump
```

For a fresh install, start with the commands below. The API applies Prisma migrations at startup.

```sh
# On a machine with Node.js 22+; copy dist to the STB if building elsewhere.
npm ci
npm run build:stb
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
docker stats --no-stream
curl -i http://127.0.0.1:8080/api/health
```

In the Cloudflare dashboard, assign the group hostname under `stei.fun` (K01) or `stei.site` (K02). Set the service type to HTTP and the URL to `http://gateway:80`. Set the token and `COOKIE_SECURE=true` in the STB's `.env`, then enable the public profile.

```sh
docker compose --profile public up -d --build --wait
docker compose --profile public ps
docker compose --profile public logs --tail=20 tunnel
curl -i "https://<group-domain>/api/health"
```

The expected response is HTTP 200 with `{"status":"ok"}`. Replace `<group-domain>` with the real assigned hostname. For the submission, record that tested service URL, the [GitHub repository](https://github.com/adhsuch/LangkahBelajar), and `README.pdf`. See the [test report](docs/TEST_REPORT.md) for verified environments.

The API reference is available at `/api/docs`; the OpenAPI document is at `/api/openapi.json`. On the STB, verify the reference locally with `curl -i http://127.0.0.1:8080/api/docs`. The K02 hostname is `nex.stei.site`; its Cloudflare route matches `^/api/.*` and points to `http://gateway:80`.

## API access and endpoints

The health endpoint is public. Use a synthetic caregiver account for application routes. Registration or login issues the `lb_session` cookie. To access another caregiver's child profile, the profile owner must grant access. For partner integrations, request a `skills:read` key from the LangkahBelajar team and send it as `X-API-Key`. The partner key reads skill metadata, at most 60 requests per minute per key (then 429 with `Retry-After`); cache the response for at least one hour.

| Endpoint group | Routes under `/api` |
|---|---|
| Documentation | `GET /docs`, `GET /openapi.json` |
| Health and partner access | `GET /health`, `GET /partner/skills` |
| Account | `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/password`; `GET/PATCH /auth/me` |
| Children and skills | `GET/POST /children`, `GET/PATCH /children/:id`, `GET /skills`, `GET /children/:id/skills` |
| Profiles and caregivers | `GET/PATCH /children/:id/learning-profile`, `GET/POST /children/:id/caregivers`, `DELETE /children/:id/caregivers/:caregiverId` |
| Sessions | `POST /children/:id/sessions`, `GET /children/:id/sessions/resumable`, `GET /sessions/:id` |
| Session actions | `PATCH /sessions/:id/{start,pause,resume,stop}`, `POST /sessions/:id/steps/:stepId/{results,advance}` |
| Progress | `GET /children/:id/progress`, `GET /children/:id/progress/:skillCode`, `POST /children/:id/progress/:skillCode/review` |
| Caregiver support | `GET/PATCH /children/:id/routines`, `GET/POST /children/:id/notes`, `GET /children/:id/summaries`, `GET /children/:id/report`, `GET /dashboard` |
| Materials and integration | `GET /materials`, `GET /materials/stored`, `GET /activities`, `GET /integrations/status` |

### Example requests

Set `BASE_URL` to `http://127.0.0.1:8080` on the STB or to the assigned HTTPS origin. Use synthetic data and keep the cookie jar private.

```sh
umask 077
curl -i "$BASE_URL/api/health"
curl -fsS -c session.cookies "$BASE_URL/api/auth/register" \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.test","displayName":"Demo","password":"example-test-password"}'
curl -fsS -b session.cookies "$BASE_URL/api/auth/me"
curl -fsS -H "X-API-Key: $PARTNER_API_KEY" "$BASE_URL/api/partner/skills"
```

See the [API specification](docs/API_SPEC.md) for payloads, authorization rules, and idempotency handling.

## Connect a partner provider

Set `MATERIAL_PROVIDER_URL`, `ACTIVITY_PROVIDER_URL`, and their API keys in the integration host’s project-root `.env` for Compose, or in `apps/integration/.env` for local npm development. The expected contract is in [docs/API_SPEC.md](docs/API_SPEC.md). If a partner's shape differs, only `apps/integration/src/acl.ts` changes.

To issue a key for another group, which can read skill metadata but no child data:

```powershell
npm run api-key:create -w @langkahbelajar/api -- partner-group-name skills:read
```

## Add Indonesian audio

The shipped pack contains **73/73 Indonesian MP3 clips** covering the existing demo instructions, letter names, choices, counting, and audio materials. They use synthetic `id-ID-GadisNeural` speech at -15% rate. The app plays these local assets before device TTS, so the included content does not require an Indonesian system voice. Text from future providers still needs a matching clip or device voice.

For users: enable audio in the child profile, then press **Dengar instruksi** or the speaker beside an answer. Reload the app once after an update; the service worker caches the audio pack for offline playback.

Generation runs only on a development machine; production does not call the TTS service. Provenance is in `apps/web/public/audio/id/PROVENANCE.json`. The generator rejects reuse when voice, rate, tool version, or spoken source text differs, preserving the actual initial generation date.

1. Open `docs/AUDIO_SCRIPT.csv`. Each row has the file name, the text, and how it should be read in `read_as`.
2. Record or generate each clip and save it in `apps/web/public/audio/id` with the exact file name. MP3, M4A, and WAV are supported.
3. Link the clips into the app:

```powershell
npm run audio:sync
npm run audio:verify
```

Run the same commands after activity content changes, so the list stays current. To generate a fresh pack on a development machine, install `edge-tts==7.4.2` and run `python3 scripts/generate-indonesian-audio.py`. The script uses the CSV `read_as` column, with no user or child data.

## Documentation

- [Product requirements](docs/PRD_LANGKAHBELAJAR.md)
- [Domain-driven design](docs/DDD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN.md)
- [API specification](docs/API_SPEC.md)
- [Course deliverables](docs/DELIVERABLES.md)
- [Development status](docs/DEVELOPMENT_STATUS.md)
- [Test report](docs/TEST_REPORT.md)


## Course-managed tunnel compatibility

The assigned `nex.stei.site` hostname uses the original course-managed tunnel. Its API origin is `http://localhost:80` and its aaPanel origin is `https://localhost:1122`. On the current STB, use:

```sh
export DOCKER_HOST=unix:///run/langkahbelajar-docker.sock
docker compose -f docker-compose.yml -f docker-compose.course.yml --profile public up -d --no-build
```

The course override uses host networking for the connector, so both existing loopback listeners can be reached. Host Nginx on port 80 proxies API requests to the container gateway on `127.0.0.1:8080`. The API and database containers remain on the private bridge. This exception to the default private connector network is required by the class-managed localhost origins; the connector retains its memory and CPU limits. Keep the original course token in the STB `.env`.

Verified on 2026-12-09 after disabling the duplicate laptop connector, including tests with Ethernet disconnected: API documentation at https://nex.stei.site/api/docs, health at https://nex.stei.site/api/health, OpenAPI JSON at https://nex.stei.site/api/openapi.json, and the aaPanel login at https://nex.stei.site/aapanel. The panel root intentionally does not expose its login; use the safety entrance URL. The aaPanel credentials are separate from the STB SSH account.

`langkahbelajar-stack.service` is enabled for automatic startup. A connector restart was tested; a full STB reboot was not performed. As of 2026-12-09, STB internet uses Wi-Fi directly. Tailscale SSH and public NEX endpoints passed with Ethernet disabled; the duplicate Fedora Cloudflare connector is stopped and disabled. Keep the STB and its hotspot online.

## Current STB demo deployment

Build the frontend before starting the gateway. The following includes the course-managed tunnel override and the explicitly synthetic catalog:

```sh
npm run build:stb
export DOCKER_HOST=unix:///run/langkahbelajar-docker.sock
docker compose -f docker-compose.yml -f docker-compose.course.yml -f docker-compose.demo.yml --profile public config --quiet
docker compose -f docker-compose.yml -f docker-compose.course.yml -f docker-compose.demo.yml --profile public up -d --build
docker compose -f docker-compose.yml -f docker-compose.course.yml -f docker-compose.demo.yml --profile public ps
curl -i http://127.0.0.1:8080/api/health
```

The installed startup unit uses the same three files with `--no-build`. Integration and provider containers have health checks, resource limits, and no published ports. Keep `.env` private. For a new installation, use the standard multi-stage Dockerfiles; the deployed ARM demo bundles were compiled on the laptop and packaged on the STB using the existing Node runtime image to avoid filling its system partition.

Laporan pengujian yang dapat dikumpulkan: [Laporan_Testing.pdf](docs/Laporan_Testing.pdf), tersedia juga di [tautan publik](https://nex.stei.site/api/testing.pdf).

## Verification on 2026-12-09

Typecheck, lint, 51 API tests, 15 integration tests, production build, and 26 browser E2E tests passed on the laptop against a dedicated test database. The Expo SDK dependency check passed, and the public Android manifest and Metro bundle returned HTTP 200. No physical phone or release APK test is claimed. See [TEST_REPORT](docs/TEST_REPORT.md) for deployment and availability limits. The private GitHub repository requires collaborator access; scanning the application QR does not require GitHub access.

## Avoid duplicate course connectors

Run the course connector only on the STB. On 2026-12-08, Fedora's `cloudflared.service` was also connected to tunnel `71b7cb89-c16f-4ac7-b564-fc043c868810`. Requests distributed to that laptop failed because it had no listener on localhost ports 80/1122. Its journal recorded the exact failing NEX PDF/health requests. This explains intermittent public 502 despite a healthy STB.

On Fedora, stop and disable that duplicate (administrator authentication is required):

```sh
sudo systemctl disable --now cloudflared
systemctl is-active cloudflared
systemctl is-enabled cloudflared
```

Expected laptop states are `inactive` and `disabled`; keep the STB's Compose tunnel running. Then repeat public health, app, docs, and PDF checks. No Cloudflare dashboard or class DNS change is required for this correction.
