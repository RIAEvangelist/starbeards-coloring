# Google Play Store Packaging (TWA / Bubblewrap), Offline Guarantee & Families Policy

Google Play accepts PWAs packaged as **Trusted Web Activities (TWA)** via Google's official **Bubblewrap CLI** (`@bubblewrap/cli`), which builds a signed Android App Bundle (`.aab`) ready for Play Console upload.

## 1. Multi-Day Offline Guarantee (Arcane OS Caching & Update Pattern)
Starbeard's Coloring uses the **Arcane OS offline-inventory and conditional update architecture** (`offline-manifest.json`, `sw.js`, `src/pwa-client.js`):
- **All 80 coloring pages + 80 Storybook Peek refs + 32 illustrated Explorer Badges + Starling Academy UI art + DBOPFS runtime + app shell (227 files, ~31 MB)** are precached up front on Service Worker installation (`arcane-pwa|["starbeards-coloring","<scope>"]|resources`).
- **Zero expiration / multi-day offline safety:** Cached files are never expired by age, and DBOPFS + `pwa-client.js` request `navigator.storage.persist()` (which Android Chrome / installed PWAs & TWAs auto-grant so Android does not evict offline pages or drawings under storage pressure).
- **Non-disruptive atomic updates:** On page load (at most once every 15 minutes, tracked in DBOPFS under `navigator.locks` — zero polling timers), the worker checks `offline-manifest.json` and assets using conditional `If-Modified-Since` / `304 Not Modified` requests. If offline or interrupted mid-check, all existing offline pages remain intact; once a complete update finishes caching, a gentle **"New Starbeard update ready · Update"** pill lets the user auto-save and reload cleanly.
- **Rebuilding the offline inventory** whenever pages or code change:
  ```bash
  node scripts/build-offline-manifest.mjs
  ```

## 2. Host the PWA over HTTPS
Publish this repository over HTTPS (for example on GitHub Pages or a custom domain such as `https://starbeards-coloring.thewizardnexus.com/`).

Verify before packaging:
- `manifest.webmanifest` resolves with `200 OK` and valid `192x192`, `512x512`, and `maskable` PNG icons.
- `sw.js` and `offline-manifest.json` register cleanly and report `All 80/80 coloring pages ready offline` in the **Parents & Teachers Privacy Hub**.
- `privacy.html` resolves at `https://<your-domain>/privacy.html` with `200 OK`.
- Zero external third-party scripts, fonts, ads, or trackers load in DevTools Network tab.

## 3. Generate the Android TWA Bundle (`.aab`)
```bash
npx @bubblewrap/cli init --manifest https://starbeards-coloring.thewizardnexus.com/manifest.webmanifest
npx @bubblewrap/cli build
```
Bubblewrap reads `manifest.webmanifest` (or `twa-manifest.template.json`) and generates `app-release-bundle.aab` plus a local signing keystore (ignored by `.gitignore`).

## 4. Connect Digital Asset Links (Removes the Browser Address Bar)
1. Upload `app-release-bundle.aab` to Google Play Console (Internal Testing track).
2. In Play Console → **Setup → App signing**, copy the **SHA-256 certificate fingerprint**.
3. Replace `REPLACE_WITH_GOOGLE_PLAY_APP_SIGNING_SHA256_FINGERPRINT` in `.well-known/assetlinks.json` and redeploy so `https://<your-domain>/.well-known/assetlinks.json` returns `200 OK` with `Content-Type: application/json`.

## 5. Google Play Families Policy & Store Listing Assets
This app is architected from day one for Google Play's **Designed for Families** requirements:
- **Privacy Policy URL:** `https://<your-domain>/privacy.html` (also linked quietly inside the math-gated **Parents & Teachers Privacy Hub**).
- **Feature Graphic (`1024×500`):** `assets/store/feature-graphic-1024x500.png`
- **Data Safety form:** *"No, this app does not collect or share user data."* All drawings, stats, and preferences remain inside the device's private **DBOPFS / OPFS** sandbox.
- **Ads / Third-party SDKs / Analytics:** None.
- **Parental Gate:** Settings, offline cache diagnostics, Privacy Policy link, local JSON export, and data-erasure controls sit behind the **Parents & Teachers Gate**.
