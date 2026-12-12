# HANS PREMIER LEAGUE - App Setup

## Important
This project currently uses an Express backend and stores data in `data.json`. The ZIP supplied for this setup did not contain `data.json`, so no existing league records were available to migrate. Keep a separate backup of the real `data.json` from the computer where the app currently runs. Do not deploy until persistent database/storage and secure login/session settings are configured.

## PWA
After deploying this app on an HTTPS domain, open the URL in Chrome (Android) or Safari (iPhone) and choose Add to Home Screen. The service worker caches only the app shell; `/api/*` requests are never cached, so scores and records are fetched from the live server. Offline mode does not allow scoring or editing.

## Android APK / iOS app
1. Install Node.js 18+ and Android Studio (Android) / Xcode on a Mac (iOS).
2. Replace `https://YOUR-HPL-DOMAIN.example` in `capacitor.config.json` with the final HTTPS hosting URL.
3. Run `npm install`.
4. Android: `npx cap add android`, then `npx cap sync android`, then `npx cap open android`. Build a signed APK from Android Studio.
5. iOS: on macOS, run `npx cap add ios`, `npx cap sync ios`, `npx cap open ios`; configure Apple signing in Xcode. An APK cannot be installed on iPhone.

## Data safety checklist before going online
- Back up `data.json` from the original running PC.
- Move data to a persistent database or persistent disk before production deployment.
- Set strong `ADMIN_USER`, `ADMIN_PASS`, and `SESSION_SECRET` environment variables.
- Use HTTPS and verify that only authorized team members can access private pages and APIs.
- Test backup/restore before importing any old records.

This package adds the installable PWA shell and Capacitor wrapper configuration. It does not yet create a deployable production APK because a real HTTPS backend URL, persistent database, and platform signing are still required.
