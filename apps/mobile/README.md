# LangkahBelajar Expo Go

This Expo SDK 58 app opens the existing HTTPS STB frontend in a WebView. Authentication, child profiles, exercises, and progress use the same core API and database as the PWA.

From the repository root:

```sh
npm ci
npm run mobile:tunnel
# In another terminal after Metro is ready:
npm run qr
```

Install a version of Expo Go that supports SDK 58. Scan `docs/qr/langkahbelajar-expo-go.png` in Expo Go on Android, or the Camera app on iOS. On the same phone, use `https://nex.stei.site/api/expo-go`. Publish the regenerated landing page, session metadata, and QR files after restarting Metro.

The Metro tunnel and development machine must stay running. The stable fallback is `https://nex.stei.site/api/app/`. The public manifest and Android Metro bundle were verified with an `Expo-Platform: android` header. No physical-device scan, native accessibility/voice check, or release APK build has been verified.

The wrapper provides safe-area layout, loading state, connection retry, a browser fallback, and Android back handling. It does not replace the web screens with native stack/tab navigation. See `docs/COURSE_CHECKLIST.md` for the remaining final-course requirements, including real partner integrations and an Android release APK.
