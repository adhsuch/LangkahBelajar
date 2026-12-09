# LangkahBelajar mobile app

Native React Native (Expo SDK 58) app for caregivers and children. It calls the LangkahBelajar core API at `https://nex.stei.site/api`, which runs on the group's STB. Partner data from NusaJejak and Senandika Sunyi, with Wikipedia Indonesia summaries, reaches the app through the core, which calls the integration service on Vercel (`https://langkahbelajar-integration.vercel.app`). The app never holds a partner API key.

## Screens and navigation

| Navigator | Screen | Purpose |
|---|---|---|
| Auth stack | Masuk | Login form with validation |
| Auth stack | Daftar | Register form with validation |
| Bottom tabs | Anak | Child profiles, start or resume a practice session |
| Bottom tabs | Kenal Budaya | Partner culture material by skill and stage, partner status |
| Bottom tabs | Progres | Stage and independent-success evidence per skill, stage review |
| Bottom tabs | Akun | Account details, open the web app, logout |
| Main stack | Tambah anak | Child profile form with validation |
| Main stack | Materi | Material detail with source and audio |
| Main stack | Ruang Anak | Step-by-step practice session for the child |

## Code layout

- `src/services/ApiService.js`: every API call, token storage, timeout, and error mapping.
- `src/context/AuthContext.tsx`: login state shared across screens.
- `src/navigation.tsx`: auth stack, main stack, and bottom tabs.
- `src/screens/`: one file per screen. `src/session/responses.tsx` holds the answer controls.
- Validation reuses the Zod schemas from `packages/shared`, the same ones the API enforces.

## Authentication

Login and register send `X-Client: mobile`, so the API returns the session token in the response body. The app stores it with `expo-secure-store` and sends it as `Authorization: Bearer <token>`. Logout deletes the session on the server and the stored token. An expired session returns the app to the login screen.

## States

Every screen shows loading, error with retry, and empty states. When a partner cannot be reached, the integration service and core fall back to stored copies; Kenal Budaya then says so, and practice continues with stored activities. Network loss and a 15-second timeout produce a clear Indonesian message instead of a crash. An answer whose send failed keeps its idempotency key, so a retry cannot record it twice.

## Run

From the repository root:

```sh
npm ci
npm run mobile            # Expo Go on the same network
npm run mobile:tunnel     # Expo Go from another network
npm test -w @langkahbelajar/mobile
```

## Demo account

Register a synthetic account in the app with any `@example.test` email and a password of at least 10 characters. No shared password is published.

## Release APK

```sh
cd apps/mobile
npx eas-cli login
npx eas-cli build --platform android --profile release-apk
```

The `release-apk` profile in `eas.json` builds an installable APK. Rename the download to `Aplikasi_Release.apk`.

## Known limits

- Letter tracing shows the letter but records no strokes; tracing is scored as completion either way.
- Routines, caregiver notes, and sharing access stay in the web app.
- Audio plays the app's 73 Indonesian clips streamed from the STB. Partner text without a clip shows a message instead of a device voice.
