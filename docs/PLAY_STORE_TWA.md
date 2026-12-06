# Google Play Store Packaging (TWA / Bubblewrap) & Families Policy Guide

Google Play accepts PWAs packaged as **Trusted Web Activities (TWA)** via Google's official **Bubblewrap CLI** (`@bubblewrap/cli`), which builds a signed Android App Bundle (`.aab`) ready for Play Console upload.

## 1. Host the PWA over HTTPS
Publish this repository over HTTPS (for example on GitHub Pages at `https://starbeards-coloring.thewizardnexus.com/` or a custom domain).

Verify before packaging:
- `manifest.webmanifest` resolves with `200 OK` and valid `192x192`, `512x512`, and `maskable` PNG icons.
- `sw.js` registers cleanly and passes offline load checks.
- Zero external third-party scripts, fonts, ads, or trackers load in DevTools Network tab.

## 2. Generate the Android TWA Bundle (`.aab`)
```bash
npx @bubblewrap/cli init --manifest https://starbeards-coloring.thewizardnexus.com/manifest.webmanifest
npx @bubblewrap/cli build
```
Bubblewrap reads `manifest.webmanifest` (or `twa-manifest.template.json`) and generates `app-release-bundle.aab` plus a local signing keystore (ignored by `.gitignore`).

## 3. Connect Digital Asset Links (Removes the Browser Address Bar)
1. Upload `app-release-bundle.aab` to Google Play Console (Internal Testing track).
2. In Play Console -> **Setup -> App signing**, copy the **SHA-256 certificate fingerprint**.
3. Replace `REPLACE_WITH_GOOGLE_PLAY_APP_SIGNING_SHA256_FINGERPRINT` in `.well-known/assetlinks.json` and redeploy so `https://<your-domain>/.well-known/assetlinks.json` returns `200 OK` with `Content-Type: application/json`.

## 4. Google Play Families Policy & Data Safety Alignment
This app is architected from day one for Google Play's **Designed for Families** requirements:
- **Data Safety form:** *"No, this app does not collect or share user data."* All drawings, stats, and preferences remain inside the browser's private on-device **DBOPFS / OPFS** sandbox.
- **Ads:** None.
- **Third-party SDKs / Analytics:** None.
- **Parental Gate:** Settings, storage diagnostics, local JSON export, and data-erasure controls sit behind the **Parents & Teachers Gate**.
- **Privacy Policy URL:** Publish a short plain-language page mirroring the in-app **Zero-Upload Privacy Promise** and link it in Play Console.
- **Offline Bundled Option (Optional):** If you ever prefer shipping all coloring pages inside the `.aab` with zero web-origin dependency, this zero-build vanilla codebase drops cleanly into Capacitor as a standalone offline Android WebView app as well.
