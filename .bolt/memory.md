# Project memory

## Product intent & audience

- Offline-first budgeting app (Vite + React) intended to be wrapped into an Android APK from the `dist/` folder.
- Users track a master budget with sub-budgets; existing user data must remain compatible (storage format unchanged across updates).
- Key features: master budget view, sub-budgets, calculator popup, Excel export, dark mode, back-button navigation.
- Domain model: items have planned quantity, purchased quantity, amount, date, and are categorized as income or expense. Purchased quantity was removed; income items should be amount + date only, with income counting once (no quantity math) toward net balances.

## Brand personality & voice

## Visual design & UX direction

- Dark mode is a supported theme (toggleable).
- Calculator appears as a popup rather than a separate page.
- Navigation supports hardware/browser back-button behavior (relevant to APK/webview context).
- Top balance card (planned vs actual net) should be compact: side-by-side layout with brief breakdown line under each, roughly half its previous height — avoid stacking that pushes the item list off-screen.
- In dark mode, small item labels (e.g. "Expense · Direct") should use the same bright emerald/red tones as the section headings ("EXPENSE", "INCOME") — avoid muted/washed-out colors for category labels.
- Income rows: hide redundant progress bar and "purchased" line for income items.

## Decisions, constraints & rationale

- Full app source was extracted from a provided zip into the project root; builds run via Vite producing `dist/`.
- Build must pass with no type errors; output includes an offline service worker, web manifest, and app icons.
- Asset paths in the build are configured as relative — required for APK wrapping tools.
- Storage format for persisted budget data is treated as immutable to preserve existing user data. Internally, income items can be stored with quantity 1 so totals work without changing the schema.
- Income is treated as plain amount + date only; quantity fields removed from the income form.

## Open questions & assumptions

- Assumed the zip contents represent the current canonical source; no upstream repo reference known.
- APK wrapping tool specifics (e.g., Capacitor, TWA, or wrapper vendor) not yet identified.
- Exact persistence mechanism (localStorage vs IndexedDB) not yet confirmed.
- Assumed old income entries (with quantity data) still display correctly; migration behavior not yet user-verified.