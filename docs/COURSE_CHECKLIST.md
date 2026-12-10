# Course deliverable mapping — 2026-12-08

Reference: the supplied Tugas Besar TST–PWAM deck, especially slides 14 and 20–26. This table distinguishes verified work from remaining final-submission requirements.

| Requirement | Evidence / current status |
|---|---|
| Tugas 2 public API and Registry | `/api/docs`, OpenAPI, Postman, health; Registry row 37 verified read-only. Public routing has shown intermittent 502; no uptime guarantee. |
| Source and README.pdf | This repository, Indonesian README.pdf, business context, architecture, endpoint list, access and request examples; original-color screenshots. Repository remains private. |
| Container resource limits | Four core STB containers (db, api, gateway, tunnel); total 704 MiB and 1.5 CPU. `db` binds `127.0.0.1:5432` only; integration and provider-sim removed from STB. |
| Caregiver test account | Self-register a synthetic account using a unique `@example.test` email. No shared public password. |
| App screens, validation, own API | Native Expo app (`apps/mobile`) and responsive web app include login/register, child profiles, Kenal Budaya partner materials, sessions, progress, and account screens. Mobile Bearer auth verified live on STB (`2026-12-10`). |
| React Native / Expo | Native Expo SDK 58 app in `apps/mobile`: auth stack (Masuk, Daftar), four tabs (Anak, Kenal Budaya, Progres, Akun), stack screens (Tambah anak, Materi, Ruang Anak), bearer token login stored with expo-secure-store, Zod form validation, `src/services/ApiService.js`, loading/error/empty/partner-down states, 20 Jest tests. Not yet run on a physical device. |
| At least two partner APIs in real features | LIVE & VERIFIED (`2026-12-10`). Integrated with k02-NusaJejak (`https://nusajejak.stei.site/api/destinations`, `/events`), k02-Senandika Sunyi (`https://senandika-sunyi.stei.site/api/destinations`), and Wikipedia Indonesia via ACL + cache + graceful fallback. Per-group outbound `X-API-Key` (`skills:read`) issued and shared privately with both SET H partners. |
| Tugas 3 integration service outside STB | LIVE & VERIFIED (`2026-12-10`). Deployed on Vercel (`https://langkahbelajar-integration.vercel.app`) with `apps/integration/README.txt`. STB `INTEGRATION_URL` points to Vercel; `integration` and `provider-sim` containers removed from STB. |
| Testing report | Actual automated results in `docs/TEST_REPORT.md` and rebuilt `docs/Laporan_Testing.pdf` (includes 55 API, 18 integration, 23 mobile Jest, 28 E2E, a 19-row functional test table, and live STB -> Vercel -> partner checks). |
| Android release APK | BUILT & VERIFIED ON DEVICE (`2026-12-10`, `v1.0.2`, `versionCode: 3`, EAS build `2b7d670a-faa9-4e0a-9f05-103d05ffc89e` from commit `60688e1` + `app.json` version bump, profile `release-apk`, existing keystore `1ucinPNmCE`). Downloaded as `Aplikasi_Release.apk` (~75.1 MB) and published in GitHub Release `v1.0.2` (Latest). Physical Android device test passed: upgrade install over `v1.0.1`, synthetic `@example.test` register/login/add child/complete session, materials and activities (LangkahBelajar fallback while partner servers returned 530), spoken text, multi-child dashboard, `Guru` caregiver invite, period report via web app (`Progres > Buat laporan periode`), and `Buka aplikasi web` button. |
| Video with both members | NOT PROVIDED. Both members must record and submit the required YouTube explanation/demo. |
| Final submission | Deck deadline: 13 December 2026, 23:59 WIB. Submit the required links, APK, testing PDF, integration README.txt and video in Edunex after outstanding items are completed. |

The application web QR is stable as long as the STB and its network remain online. The Expo QR changes with Metro's tunnel and requires the development process to remain running. No real credentials belong in the README, screenshots, Registry, or source control.

The 2026-12-09 audio follow-up supplies 73/73 synthetic Indonesian clips, with actual MP3 decoding and online/offline browser playback coverage. Human pronunciation/educator and physical-device reviews remain outstanding. Wi-Fi/Tailscale and public NEX access passed with Ethernet disconnected after the duplicate Fedora connector was disabled.
