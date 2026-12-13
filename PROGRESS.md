# Progress

## Modules
- [x] Project skeleton (Express API + Vite client, `/api/health`, staff app shell)
- [x] Data models and repositories
- [x] Seed data with demo roles, menu, tables, orders, reservations and invoices
- [x] Auth + roles (httpOnly JWT cookie, ADMIN/WAITER/KITCHEN/CASHIER)
- [x] Menu management
- [x] Tables and QR codes
- [x] Public QR menu + ordering
- [x] Staff orders and order rounds
- [x] Kitchen display
- [x] Billing and payments
- [x] Table reservations
- [x] Dashboard data
- [x] UI polish, responsive states and README documentation

## Known issues
- No automated test suite is checked in. Backend verification has been isolated API smoke tests plus client/server builds.
- Client production build warns that the single JS chunk is over 500 kB. Acceptable for the demo; route-level code splitting can follow.
- Oxlint reports four Fast Refresh warnings for shared exports in `AuthProvider`, `badge` and `button`. No lint errors.
- Visual regression is not automated. This polish pass used headless screenshots plus 360px/1280px DOM overflow and dialog-bound checks.
- Node 22.12+ is required by `cn`/Vite. Documented in the README.

## Decisions
- Money is stored and computed as integer paise; UI formats `Rs.` with `en-IN` grouping.
- Dates use `YYYY-MM-DD`, times `HH:mm`; service dates are IST. Display dates use shared Intl helpers.
- JWT lives in an httpOnly cookie. No tokens in localStorage.
- Bills are computed server-side as subtotal - discount + service charge + tax.
- Reservations insert one slot row per 30-minute block; duplicate-key conflicts return 409.
- Global mutation errors surface as lightweight toasts; forms keep inline error messages.
- Public QR ordering caps each line at 10 and uses a mobile bottom-sheet review flow.
- Server startup/shutdown/seed logs are intentional operational output.
- `README.md` is the single setup/demo reference; no new dependencies were added for polish.

## Verification
- `client`: `npm run build` passes.
- `client`: `npm run lint` passes with only Fast Refresh warnings.
- `server`: `npm run build` passes.
- Headless checks found no horizontal overflow or runtime errors at 360px/1280px across staff, booking, 404 and public QR pages.
- Mobile dialogs/bottom sheet fit the 360x800 viewport; the order composer scrolls within its max height.
