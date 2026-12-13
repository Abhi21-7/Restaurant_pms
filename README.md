# Restaurant PMS

A demo restaurant management system for a hotel dining room: staff ordering, kitchen display,
billing, table reservations, QR table ordering and a service dashboard.

## Stack

- Client: React, Vite, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, React Router
- Server: Node, Express, TypeScript, MongoDB Atlas with Mongoose, Zod
- Auth: JWT in an httpOnly cookie; public QR menu and booking routes require no login

## Prerequisites

- Node.js 22.12+
- A MongoDB Atlas connection string, or a local MongoDB instance
- npm

## Setup

1. Install server dependencies and create the environment file:

   ```bash
   cd server
   cp .env.example .env
   npm install
   ```

2. Edit `server/.env`:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/restaurant_pms
   JWT_SECRET=replace-with-a-long-random-secret
   PORT=4000
   ```

   `CORS_ORIGIN` is optional. In development the Vite proxy handles `/api`, so it can stay unset.

3. Seed the demo data. Use `--force` to clear and recreate the demo collections:

   ```bash
   npm run seed -- --force
   ```

4. Start the API:

   ```bash
   npm run dev
   ```

5. In a second terminal, install and start the client:

   ```bash
   cd client
   npm install
   npm run dev
   ```

   Open <http://localhost:5173>. The Vite dev server proxies `/api` to
   `http://localhost:4000`.

## Demo logins

Password for every demo account: `Demo@1234`

| Role | Email | Main access |
| --- | --- | --- |
| ADMIN | `admin@demo.food` | Everything |
| WAITER | `waiter@demo.food` | Orders, tables, reservations |
| KITCHEN | `kitchen@demo.food` | Kitchen display |
| CASHIER | `cashier@demo.food` | Billing and payments |

## Demo flows

- Staff sign in: <http://localhost:5173/login>
- Public table booking: <http://localhost:5173/book>
- QR table menu: open **Tables** as ADMIN or WAITER, then use **Open menu** or scan a table QR code
- Table reservations: sign in as ADMIN or WAITER and open **Reservations**
- Billing: sign in as ADMIN or CASHIER, create an invoice from an open tab and record payments

## Deploy to Vercel

The root `vercel.json` configures the Vite client (`Restaurant_pms-client`) and Express API
(`Restaurant_pms-server`) as services in one Vercel project. The client handles `/`, while `/api/*`
is routed to the server. Configure `MONGODB_URI` and `JWT_SECRET` as Vercel environment variables
for the server service.

## Scripts

Server (`server/`):

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the API with watch mode |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled API |
| `npm run seed -- --force` | Reset and seed demo data |

Client (`client/`):

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Run Oxlint |
| `npm run preview` | Preview the production build |

## Project notes

- Money is stored as integer paise. Display amounts use `Rs.` and `en-IN` grouping.
- Dates use `YYYY-MM-DD`, times use `HH:mm`, and service dates are interpreted in IST.
- Prices, discounts, service charge and tax are computed on the server.
- The bill is computed as subtotal − discount + service charge + tax.
- One open dine-in order is allowed per table; additional items are added as rounds.
- Reservations use 30-minute slots with a 90-minute default seating duration.
- For production, build `client/dist`, serve it from a static host, and proxy `/api` to the API.
- `npm run seed -- --force` is destructive and should not be run against production data.
