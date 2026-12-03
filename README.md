# Hierarchical Budgeting — updated build

## What changed in this update
- Settings menu with Soft Dark Mode (persisted) and a "Show Item Dates" toggle
- Planned vs. Purchased quantity tracking everywhere, with color-coded progress bars
- Unit selector (None / Kg / Liter / Pcs / Pack) on every line item
- Custom in-app calculator popup for the Unit Price field (no system keyboard)
- Proper phone/browser back-button navigation (Sub → Master → Home, modal → close)
- Budget cloning ("Copy of ...", with an option to reset purchased quantities)
- Excel export rebuilt for mobile WebViews/APKs (Web Share API → data-URI → blob fallback chain)
- Offline support: a service worker (`public/sw.js`) + web manifest (`public/manifest.json`)
  so the built app keeps working with no network connection at all — this is what you'll
  want for the APK build.
- Existing data in `localStorage` migrates automatically to the new data shape; nothing
  you've already entered will be lost.

## Building it

This was prepared without network access, so it hasn't been run through `npm install` /
`npm run build` yet. On your machine (or in Claude Code, which can run real builds):

```bash
npm install
npm run build
```

This produces a `dist/` folder — that's the "final built folder" you'd hand to your
APK-wrapping tool, same as before.

A couple of things specific to this update, worth knowing before you wrap it:

- `vite.config.ts` now sets `base: './'`, so all asset paths in `dist/index.html` are
  relative. This matters for APK wrappers that load the app from a non-root path or a
  custom scheme instead of `https://yourdomain/`.
- `public/manifest.json` and `public/sw.js` get copied into `dist/` automatically by Vite's
  build (anything in `public/` is copied as-is). The service worker registers itself from
  `main.tsx` and will cache everything it needs on first load, so as long as the device is
  online the very first time the app opens, it'll keep working fully offline after that —
  including after a phone restart, airplane mode, etc.
- If your APK-wrapping tool asks you to point it at a web manifest, `manifest.json` is
  already in the root of `dist/`.
- If you used to manually tweak a manifest/service-worker file after getting the `dist/`
  folder from Bolt, you likely don't need to do that step anymore — it's baked in here.
  If your specific tool still needs its own manifest format, the real app data (name,
  icons, theme colors) all lives in `public/manifest.json` so you can model it after that.

## Notes
- No new npm dependencies were added — still just Vite + React + Tailwind + `xlsx`.
- The calculator popup, settings modal, theme system, and back-button handling are all
  hand-built (no extra libraries), so there's nothing extra to install for those.
