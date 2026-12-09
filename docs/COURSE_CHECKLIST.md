# Course deliverable mapping — 2026-12-08

Reference: the supplied Tugas Besar TST–PWAM deck, especially slides 14 and 20–26. This table distinguishes verified work from remaining final-submission requirements.

| Requirement | Evidence / current status |
|---|---|
| Tugas 2 public API and Registry | `/api/docs`, OpenAPI, Postman, health; Registry row 37 verified read-only. Public routing has shown intermittent 502; no uptime guarantee. |
| Source and README.pdf | This repository, Indonesian README.pdf, architecture, endpoint list, access and request examples; original-color screenshots. Repository remains private. |
| Container resource limits | Six STB demo containers; total 864 MiB and 2 CPU. No database/provider port published. |
| Caregiver test account | Self-register a synthetic account using a unique `@example.test` email. No shared public password. |
| App screens, validation, own API | Existing responsive app includes login/register, child profiles, home, sessions, progress, material catalog, and settings. Browser E2E verifies desktop/mobile journeys. |
| React Native / Expo | Native Expo SDK 58 app in `apps/mobile`: auth stack (Masuk, Daftar), four tabs (Anak, Kenal Budaya, Progres, Akun), stack screens (Tambah anak, Materi, Ruang Anak), bearer token login stored with expo-secure-store, Zod form validation, `src/services/ApiService.js`, loading/error/empty/partner-down states, 20 Jest tests. Not yet run on a physical device. |
| At least two partner APIs in real features | NOT COMPLETE. Assigned SET H partners: k02-NusaJejak and k02-Senandika Sunyi. Per-group outbound keys are private; provider adapters currently consume synthetic demo data. Real contracts, consent/access, usage screenshots, and failure tests against those groups remain necessary. |
| Tugas 3 integration service outside STB | NOT COMPLETE. The optional STB demo catalog is only for exercising the application. Deploy the final combined partner service outside the STB, and document the agreed partner contracts in both READMEs. |
| Testing report | Actual automated results in TEST_REPORT.md and Laporan_Testing.pdf; no Jest/native device tests are claimed. |
| Android release APK | NOT BUILT. `eas.json` has a `release-apk` profile; the build needs the owner's Expo login. Icon and splash use the LangkahBelajar step mark. |
| Video with both members | NOT PROVIDED. Both members must record and submit the required YouTube explanation/demo. |
| Final submission | Deck deadline: 13 December 2026, 23:59 WIB. Submit the required links, APK, testing PDF, integration README.txt and video in Edunex after outstanding items are completed. |

The application web QR is stable as long as the STB and its network remain online. The Expo QR changes with Metro's tunnel and requires the development process to remain running. No real credentials belong in the README, screenshots, Registry, or source control.

The 2026-12-09 audio follow-up supplies 73/73 synthetic Indonesian clips, with actual MP3 decoding and online/offline browser playback coverage. Human pronunciation/educator and physical-device reviews remain outstanding. Wi-Fi/Tailscale and public NEX access passed with Ethernet disconnected after the duplicate Fedora connector was disabled.
