# Restaurant System (Demo) - Project Instructions
## What this is
Web app for a hotel's restaurant: food ordering and table booking. Modules: auth + roles,
menu, tables (with QR codes), public QR menu + ordering, staff orders, kitchen display,
billing, table reservations, dashboard. Out of scope: room booking, delivery, payment
gateway, inventory, aggregator integrations.
## Stack
- Client: React + Vite + TypeScript, Tailwind, shadcn/ui, React Router, TanStack Query,
React Hook Form + Zod, date-fns, Recharts, lucide-react
- Server: Node + Express + TypeScript, MongoDB Atlas + Mongoose, Zod
- Auth: JWT in httpOnly cookie, bcryptjs. Public routes (QR menu, reservation) need no login.
- We will migrate to PostgreSQL (Prisma) later: follow the PERN-ready rules.
## Architecture rules
1. Layers: routes -> controllers -> services -> repositories -> models.
2. ONLY repositories/models import mongoose. Repositories return plain objects with a
string `id` (never _id/ObjectId).
3. API under /api. Success { data }, failure { error: { message, code } }.
4. Protected routes use auth + requireRole(...). Validate all input with Zod.
5. Prices, totals and tax are ALWAYS computed on the server from the database. Never trust
prices or totals sent by the client.
6. Frontend has no business logic and calls relative /api/... URLs.
## PERN-ready data rules
- Money: integer paise. Never floats. UI shows "Rs." with en-IN grouping.
- Dates "YYYY-MM-DD" and times "HH:mm" are strings. Timestamps (createdAt) are real Dates.
"Today" = IST.
- IDs are strings. charges/items/payments/slots are separate collections referencing ids
(no embedded arrays). Every document has restaurantId, createdAt, updatedAt; filter all
queries by req.user.restaurantId (public routes: resolve it from the table token).
## Business rules
- orderItem stores a SNAPSHOT of name and price at order time. Item status:
NEW -> PREPARING -> READY -> SERVED (or CANCELLED). Order status OPEN -> BILLED -> PAID.
- One open DINE_IN order per table; more items are added as new "rounds".
- Reservations use 30-minute slots. A reservation inserts one tableSlots row per slot with a
UNIQUE index (tableId, date, slot). Duplicate-key error => 409 "Table not available"; clean
up what you created. Duration default 90 min (restaurant setting).
- Bill is COMPUTED: subtotal - discount + service charge + tax. Tax/service charge are
restaurant settings (placeholders in the demo). Numbers: ORD-, RES-, INV-, RCPT- from an
atomic counters collection ($inc).
- Public endpoints: rate-limit them, cap quantities, validate the table token.
## Roles
ADMIN everything. WAITER tables, orders, reservations. KITCHEN kitchen display only.
CASHIER billing and payments.
## Design (minimal, elegant)
Ivory #FAF8F4 background, white cards, ink #1F2A28, muted #6B7773, hairline #E7E2D8,
primary deep green #1F3D36, gold accent #B08D57. Status colours muted: new #6B8CAE,
preparing #C79A45, ready #4F8A6B, served #9AA3A0, cancelled #B5655F. Playfair Display
only for titles/big numbers, Inter for UI (self-host @fontsource). 8px grid, radius 10-12px,
1px borders, no gradients/heavy shadows, one primary button per screen, thin lucide icons,
tinted status badges. Loading skeletons, empty states, mobile-first (360px).
## Commands / Do NOT
- server: npm run dev | build | start | seed (--force to re-seed; never on production
unless I say so). client: npm run dev | build.
- No mongoose outside repositories/models. No new libraries without asking. No tokens in
localStorage. Do not commit .env. Do not change models/indexes without telling me.
## Session continuity
Read AGENTS.md and PROGRESS.md at session start. Update PROGRESS.md when asked. Report bugs
outside the task and log them under Known issues. After each task run build + typecheck and
list changed files.
