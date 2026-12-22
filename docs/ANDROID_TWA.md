# Android Installation & Google Play Store (TWA) Guide

## Current Status
CreatorKit is **ready for direct Android installation as a PWA** via Google Chrome once deployed over HTTPS. In `src/lib/releases.ts`, Android is truthfully listed as **`"Install in browser"`** until a signed Trusted Web Activity (TWA) is published on Google Play.

- Manifest: `src/app/manifest.ts` (`start_url: "/app"`, `display: "standalone"`, `theme_color: "#0c0d15"`)
- Icons: `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`
- Service worker: `public/sw.js` (caches static shell & `/offline` only; never caches `/api/*`, `/auth/*`, `/admin`, or private media)
- Digital Asset Links template: `public/.well-known/assetlinks.json.template`

---

## Play Store Packaging (TWA)

When you are ready to list CreatorKit on Google Play:

1. Register a Google Play Console developer account (one-time ~$25 fee).
2. Generate a Trusted Web Activity (TWA) project using [PWABuilder](https://www.pwabuilder.com/) or [Bubblewrap CLI](https://github.com/GoogleChromeLabs/bubblewrap) pointing to `https://YOUR_PRODUCTION_DOMAIN/app`.
3. Configure Digital Asset Links (steps below) so Chrome hides the address bar inside the TWA.
4. Run the real-device QA checklist below on at least one physical Android phone.
5. Prepare store icon (512×512), feature graphic, real screenshots, privacy policy URL (`/privacy`), data safety disclosures, and support email before submitting to Google Play.

---

## Digital Asset Links Setup

1. Copy the template to the live well-known path:
   ```bash
   cp public/.well-known/assetlinks.json.template public/.well-known/assetlinks.json
   ```
2. Replace `YOUR_ANDROID_PACKAGE_NAME` with your TWA package ID (e.g. `app.creatorkit.twa`).
3. Obtain the **SHA-256 certificate fingerprint** from your signing key:
   - **If using Google Play App Signing (recommended):** Play Console → **Setup → App signing → App signing key certificate → SHA-256 certificate fingerprint**.
   - **From a local upload keystore:**
     ```bash
     keytool -list -v -keystore android.keystore -alias android | grep SHA256
     ```
4. Replace `YOUR_SHA256_CERT_FINGERPRINT` with the colon-separated uppercase hex string. (If testing locally with an upload key before Play App Signing, temporarily include both fingerprints in `sha256_cert_fingerprints`.)
5. Deploy and verify the file is served at `https://YOUR_PRODUCTION_DOMAIN/.well-known/assetlinks.json` with:
   - HTTP `200 OK` (no redirects)
   - `Content-Type: application/json`
   - No authentication or bot challenge blocking Google's verifier
6. Validate with Google's Digital Asset Links statement check:
   ```bash
   curl "https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://YOUR_PRODUCTION_DOMAIN&relation=delegate_permission/common.handle_all_urls"
   ```

> **Note:** Do not commit fake fingerprints to `public/.well-known/assetlinks.json`. Keep real fingerprints only after generating your keystore or Play App Signing key.

---

## Real-Device Android QA Checklist

Before submitting to Google Play or changing Android's status in `src/lib/releases.ts`:

- [ ] **Install & launch:** Installs cleanly via Chrome PWA prompt and/or signed TWA AAB; opens to `/app` with correct icon and splash screen.
- [ ] **Full-screen TWA bar:** No Chrome URL bar appears inside the TWA (confirms Digital Asset Links verification succeeded).
- [ ] **Auth & session persistence:** Sign in, force-close app, reopen — user remains signed in; sign out clears session cleanly.
- [ ] **Hardware / gesture back navigation:** Back button navigates cleanly within the app and exits only from the root screen.
- [ ] **Virtual keyboard behavior:** Focusing inputs (Planner, Scripts, Hashtags, Performance forms) scrolls them into view without covering submit buttons.
- [ ] **Private media upload:** Image upload picker works with Android gallery/camera and renders previews properly.
- [ ] **Offline fallback:** Turning on Airplane Mode shows `/offline` cleanly; no private API data, `/auth/*`, `/admin`, or private media images leak from cache.
- [ ] **360 px mobile layout:** No horizontal overflow, clipped cards, or overlapping fixed navigation bars at 360 px width.
- [ ] **Status bar & safe areas:** Theme color (`#0c0d15`) blends cleanly with status/navigation bars on light and dark system settings.
- [ ] **Deep links & external URLs:** External links open in Custom Tabs / default browser; `/privacy` and `/terms` remain accessible.
