# Project memory

## Product intent & audience

- Offline-first budgeting app (Vite + React) intended to be wrapped into an Android APK from the `dist/` folder.
- Users track a master budget with sub-budgets; existing user data must remain compatible (storage format unchanged across updates).
- Key features: master budget view, sub-budgets, calculator popup, Excel export, dark mode, back-button navigation.

## Brand personality & voice

## Visual design & UX direction

- Dark mode is a supported theme (toggleable).
- Calculator appears as a popup rather than a separate page.
- Navigation supports hardware/browser back-button behavior (relevant to APK/webview context).

## Decisions, constraints & rationale

- Full app source was extracted from a provided zip into the project root; builds run via Vite producing `dist/`.
- Build must pass with no type errors; output includes an offline service worker, web manifest, and app icons.
- Asset paths in the build are configured as relative — required for APK wrapping tools.
- Storage format for persisted budget data is treated as immutable to preserve existing user data.

## Open questions & assumptions

- Assumed the zip contents represent the current canonical source; no upstream repo reference known.
- APK wrapping tool specifics (e.g., Capacitor, TWA, or wrapper vendor) not yet identified.
- Exact persistence mechanism (localStorage vs IndexedDB) not yet confirmed.