# Development Status

Last updated: 2026-12-10

| Phase | Status |
|---|---|
| 00 Repository audit and architecture | Done |
| 01 Foundation | Done |
| 02 Child profiles and targets | Done |
| 03 Sessions and practice modules | Done |
| 04 Mastery and progress | Done |
| 05 Material and activity integration | Done against simulated providers |
| 06 Caregiver support and routines | Done, reminders are in-app only |
| 07 Integration and API hardening | Done |
| 08 UI/UX and accessibility polish | Done, automated checks only |
| 09 Final quality assurance | Public NEX and Tailscale passed without Ethernet on 2026-12-09; duplicate laptop connector disabled |
| UI redesign (Engklek) | Done, see [DESIGN.md](DESIGN.md) |
| School partnership stage 1 (shared caregiving) | Done: caregiver list and revoke, multi-child dashboard, printable period report. Organization accounts and licensing are not built |
| Built-in Indonesian audio | 73/73 synthetic Indonesian clips supplied; playback and offline regression checks added |

## Open items

- **Audio pack supplied:** all 73 phrases in `docs/AUDIO_SCRIPT.csv` have MP3 assets. Generated speech still needs human pronunciation/educator review; new provider text may require additional clips.

0. **Intermittent native crash in the API test process** on Windows with Node 24. The root cause is unknown, and the test runner reruns once. See [TEST_REPORT.md](TEST_REPORT.md).

1. **Public STB connectivity verified on 2026-12-09.** The duplicate Fedora connector was disabled, resolving the sampled 502 errors. Public app/docs/health returned 9/9 HTTP 200 with STB Ethernet disabled; Wi-Fi and Tailscale remain active. Earlier diagnostics below are historical. See TEST_REPORT.md.
2. **Partner integration is live through Vercel.** The STB core calls `https://langkahbelajar-integration.vercel.app`, which reads NusaJejak, Senandika Sunyi, and Wikipedia Indonesia. The written agreements in both groups' READMEs and delivery of our partner keys remain outstanding.
3. **STB confirmed:** Armbian aarch64, about 1.8 GiB RAM, SanDisk XFS storage. The system partition remains nearly full; application storage uses the SanDisk.
4. **Dependency advisory.** `npm audit` reports 4 high findings in `deepmerge-ts` and `effect`, pulled in by the Prisma 6 CLI config package. The fix is a breaking move to Prisma 7. The CLI runs only for migrations and does not process user input, so the upgrade was deferred.
5. **Accessibility needs people.** Automated checks pass, but screen readers, real devices, and the Indonesian text-to-speech voice have not been tested. Educators still need to evaluate the design.

## Known limits

- The clients are a responsive installable PWA and a native Expo SDK 58 app (`apps/mobile`) with stack and tab navigation, bearer token login, and a native practice session. Physical-device validation and the release APK remain outstanding.
- Letter tracing in the native app shows the letter but records no strokes; it is scored as completion, the same as on the web.
- Starting a session and saving answers need a connection to the STB. Offline mode covers stored materials only.
- Reminders appear on the home screen. Push delivery is not built.
- Speech plays the app's own clips first. New provider text without a clip uses a device voice only if it is Indonesian, and otherwise shows a message.
- The integration service's own cache is in memory. The durable copy is in the core database.
- Login rate limiting is per process, which fits the single STB instance.

## Decisions

- Business model: free for families; schools (SLB) and clinics later pay per child per year for organization features. Stage 1 builds only on existing caregiver relations, with no payment or package selection in the app.

- Development is in English, and the UI stays in Bahasa Indonesia.
- The integration service is separate from the core, following Figure 1 of the paper.
- Unrelated caregivers receive `404` rather than `403`.
- Starter activities never count toward mastery.
- A skipped step is recorded as skipped, not as a failure.
- Caregivers and children use separate spaces. Leaving Ruang Anak takes a 2-second hold or typing KELUAR.
- Session activities follow a fixed skill order, so the routine stays predictable.
- Gentle motion is on by default for new profiles. "Tampilan tenang" and the OS reduced-motion setting turn it off.
- Counting objects and pictures named in an instruction always show, because they are the question rather than an optional cue.


## Course documentation update — 2026-12-07

Swagger UI, complete request/response contracts for 38 operations, Postman, access guidance, and the Indonesian five-page README.pdf are deployed to the STB. A self-contained Swagger page and browser GET health execution were verified. Targeted runtime checks passed 22/22; 18 observed responses matched the contract. Registry already contains the NEX documentation URL. Two per-group partner keys are stored privately. Public 502 responses remain intermittent, including failed unversioned PDF/aaPanel asset requests; use the versioned PDF download in the guide. GitHub publication of these new files and real partner integration remain outstanding.


## App sharing and Expo update — 2026-12-08

The frontend is hosted on the STB at `/api/app/`, with self-contained JavaScript/CSS and correct subpath routing. Stable web QR and a separate temporary Expo Go QR are included in README/PDF. The Expo launcher describes Metro's lifetime and the web fallback. Registration, child creation, session start, and saving a correct exercise response were verified in the public browser using synthetic data. The optional integration/provider demo now runs in resource-limited STB containers; it is not the final cross-group integration service. Full automated checks and public Expo manifest/bundle verification are recorded in TEST_REPORT.md. See COURSE_CHECKLIST.md for the exact final-deliverable gaps.

Historical 2026-12-08 verification: app/docs/health were reachable, but PDF delivery returned 502. On 2026-12-09 the duplicate laptop connector was disabled; both public PDFs returned 200 with matching hashes, including without Ethernet.

Root cause identified for sampled public 502: Fedora system cloudflared is a second connector for the same class tunnel, with no localhost:80 origin. Its logs exactly match failing public requests. Stopping/disabling it requires Fedora administrator authentication; user action has been requested. No class account change is needed for that correction.


## Audio pack completion — 2026-12-09

The previous 0/73 manifest was the immediate cause of missing built-in speech. Added 73 synthetic Indonesian MP3s from the existing read_as script, with source/settings provenance, cache-version checks, a v3 service-worker cache, and real-asset online/offline browser tests. Generation happens on the development machine only; application playback serves static files. Full test/deployment outcomes are recorded in TEST_REPORT.md.
