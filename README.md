# Starbeard’s Coloring Studio

A cozy, **100% private, offline-first children’s coloring PWA** set in the storybook cosmos of **Juliet, Uni, and Captain Starbeard** — built to package cleanly for the **Google Play Store** as a Trusted Web Activity (TWA).

## Highlights

- **Starbeard-Derived Palettes, Glitter & Textures:**
  - **18 Storybook Colors** inspired by *Juliet’s Grand Adventures* and *The Adventures of Starbeard and Uni* (Starlight Gold, Juliet’s Cape Red, Captain Navy, Uni Snow White, Moonlit Lavender, Starwater Aqua, Doughnut Coral, etc.).
  - **8 Sparkling Glitter Swatches** + a live **Glitter Wand** brush and glitter **Magic Fill**.
  - **8 Starbeard Texture Patterns** (Juliet’s Star Coat, Doughnut Sprinkles, Starwater Ripples, Uni Mane Stripes, Moonlit Blossoms, Planet Polka Dots, Golden Compass Quilt, Nebula Velvet) that work with both brushes and Magic Fill.
- **Kid-Proof Dual-Layer Canvas:**
  - Colors, glitter, and textures paint underneath crisp black line-art outlines so kids never accidentally paint over or erase the drawing lines.
  - Supports **Magic Fill (tap-to-fill)**, **Smooth Brush**, **Storybook Crayon**, **Glitter Wand**, **Eraser**, 25-step **Undo/Redo**, **Save to Device Gallery**, and **Download PNG**.
- **100% On-Device Private Storage with DBOPFS:**
  - Vendors authentic **DBOPFS v1.0.0** (`vendor/dbopfs/`) backed by the browser's **Origin Private File System (OPFS)** under `/apps/starbeards-coloring`.
  - Saves artworks, creative progress stats, Explorer Badges, and classroom preferences strictly on the child's device.
- **Parent & Teacher Hub (Parental Gate):**
  - Makes crystal clear that **zero personal info, drawings, or stats are ever uploaded anywhere** — zero cloud accounts, zero ads, zero trackers, zero external CDNs.
  - Includes a live DBOPFS sandbox inspector, classroom accessibility controls (High-Contrast Outlines, Extra-Large Touch Targets, Calm/Reduced Motion, Gentle Chimes), local stats JSON export, and two-step local data erase.
- **Google Play Store TWA Ready:**
  - Complete `manifest.webmanifest`, offline precaching `sw.js`, `.well-known/assetlinks.json`, `twa-manifest.template.json`, and step-by-step guide in [`docs/PLAY_STORE_TWA.md`](docs/PLAY_STORE_TWA.md).

## Run Locally

```bash
npm run dev
# Open http://127.0.0.1:8787/
```

## Art Curation Workflow

`data/art-review-catalog.json` catalogs all existing Starbeard storybook illustrations, comics, and character assets from `RIAEvangelist/starbeards-library` and `Dress Up Game Android` so approved scenes can be reviewed and converted into crisp coloring line-art sheets under `assets/pages/`.

## Licensing & Third-Party Notices

- Vendored **DBOPFS v1.0.0** runtime in `vendor/dbopfs/` retains its original `LICENSE` and `NOTICE` (`TheWizardNexus/DBOPFS`).
- All Starbeard, Juliet, Uni, and companion storybook/comic artwork and character designs are copyright © Brandon Nozaki Miller / The Wizard Nexus.
