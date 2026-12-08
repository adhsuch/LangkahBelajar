# Expo Go and sharing implementation plan

Goal: make the existing LangkahBelajar screens reachable through a stable app URL, add an Expo Go entry point, provide truthful QR instructions, and commit/push the complete requested changes.

- [x] Host the existing PWA at /api/app/ with correct router, asset, audio and service worker base paths.
- [x] Add an Expo SDK 58 app using the Expo-Go-supported WebView, with loading, network-error, browser fallback, and Android back handling.
- [x] Run Metro and verify the development manifest/bundle URL before publishing its separate QR.
- [x] Add a stable web-app QR, usage walkthrough, Expo instructions, and current limitations to README/PDF.
- [x] Run appropriate checks and inspect the public login/registration flow; keep real keys and sessions outside Git.
- [x] Review staged files, commit all requested project changes, and push to the authenticated GitHub remote.

The Expo app reuses the existing app in WebView rather than claiming a native rewrite. Expo Go development access requires Metro to be running; the web-app QR is the durable entry point. An Android release APK remains a separate build deliverable if not produced in this task.
