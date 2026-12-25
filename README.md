# ParcelPro — Courier & Parcel Management Platform

A full-stack courier management platform for booking, dispatching, tracking, and delivering parcels. ParcelPro ships with role-based dashboards for **Customers**, **Branch Operators**, and **Admins**, an auditable parcel lifecycle, server-enforced branch authorization, and SSLCommerz payment integration.

## Live Links

| Service | URL |
|---|---|
| Web App | https://parcelpro-courier.vercel.app |
| API Server | https://parcelpro-server-eight.vercel.app |
| Repository | https://github.com/sojib-fullstack-dev/Parcel-Pro-Full-Stack |

---

## Features

### Public
- Marketing homepage with animated sections (Framer Motion), services, how-it-works, fee calculator, and courier hero background.
- **Public parcel tracking** by tracking ID with a sanitized status timeline (no customer or staff PII).
- **Delivery fee calculator** that uses the same server-side pricing rules as booking.
- Customer registration and login.

### Customer
- Dashboard with parcel overview and status summary.
- **Book a parcel** with sender/receiver details, origin/destination branch selection, weight, and PREPAID or COD payment.
- Parcel list, parcel detail, and full status timeline.
- Cancel a parcel before it is received at the origin branch.
- Prepaid payment through SSLCommerz with retry support and payment result page.
- Payment history and profile management.

### Branch Operator
- Branch-scoped dashboard showing only parcels at, out for delivery from, or inbound to the operator's branch.
- Workflow actions: receive at origin, dispatch to destination, mark arrived, out for delivery, deliver, and mark delivery failed.
- Delivery confirmation with receiver details; COD collection enforced at delivery.
- Branch context is derived **server-side from the live user record**, never from client input.

### Admin
- Reports overview dashboard.
- Manage **branches**: create, edit, view, and delete.
- Manage **operators**: create, deactivate, reactivate, and reassign to another branch.
- Manage **users**: view details, ban/unban, change role, and revoke sessions.
- View all **parcels** and **payments** across branches.

### Platform & Security
- **Better Auth** with email + password, admin plugin, and JWT plugin (short-lived EdDSA Bearer tokens).
- Role-based route protection (`CUSTOMER`, `OPERATOR`, `ADMIN`) enforced by Express middleware.
- Atomic parcel state transitions with conditional Mongo queries.
- Append-only tracking events for every status change (public + internal notes).
- Server-to-server SSLCommerz verification and idempotent IPN handling; browser redirect is never trusted as proof of payment.
- `Cache-Control: no-store` on all API responses.
- Pricing and validation are authoritative on the server — the client never submits a price.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, shadcn/ui (Base UI), Sonner |
| Backend | Express 5, TypeScript (ESM), Mongoose 9, MongoDB |
| Auth | Better Auth (email/password), admin plugin, JWT plugin (`jose`) |
| Payments | SSLCommerz (sandbox + production) |
| Deployment | Vercel (client + server) |

---

## Architecture

```mermaid
flowchart LR
    Browser[Browser] -->|HTTPS| Next[Next.js Client]
    Next -->|/api/auth/* + /api/v1/* rewrites| API[Express API]
    API -->|Mongoose| DB[(MongoDB)]
    API -->|Validation / IPN| SSL[SSLCommerz]
    API -->|JWT + session| Auth[Better Auth]
```

- **`parcelpro-client`** is the Next.js UI. Browser requests to `/api/auth/*` and `/api/v1/*` are proxied through Next.js rewrites to the API, keeping Better Auth session cookies on the client domain.
- **`parcelpro-server`** is the single authority for authentication, authorization, pricing, payments, and parcel state.
- Browsers never talk to MongoDB directly.

### Parcel Lifecycle

```text
PENDING_PAYMENT ──(prepaid paid)──▶ BOOKED ──(operator receives)──▶ RECEIVED_AT_ORIGIN
                                                                         │
                                                                         ▼
DELIVERED ◀── OUT_FOR_DELIVERY ◀── AT_DESTINATION_BRANCH ◀── IN_TRANSIT
   ▲                  │                        ▲
   └── delivery-failed ───────────────────────┘   (attempt count +1, back to branch)

CANCELLED  ← customer (only before origin receipt)
RETURNED   ← reserved, not implemented
```

### Pricing Rules

- Intra-Dhaka (both branches in Dhaka district): **60 BDT** for the first kg.
- Inter-district: **120 BDT** for the first kg.
- Each additional chargeable kg: **+20 BDT**.
- Chargeable weight uses `Math.ceil(weightKg)`; maximum weight is **50 kg**.
- Prepaid orders are paid online via SSLCommerz; COD orders are collected on delivery.

---

## Project Structure

```text
Parcel-Pro-Full Stack/
├── parcelpro-client/          # Next.js 16 frontend
│   ├── public/                # Static assets (hero background, etc.)
│   └── src/
│       ├── app/               # Routes: (auth), dashboard/{admin,customer,operator}, track
│       ├── components/        # UI, home sections, dashboard components
│       └── lib/               # API client, auth helpers, domain types
├── parcelpro-server/          # Express 5 + TypeScript API
│   └── src/
│       ├── config/            # env, db, jwt, sslcommerz
│       ├── middlewares/       # global error handler
│       ├── modules/           # auth, branch, parcel, operator, admin, payment, tracking
│       ├── routes/            # /api/v1 module registry
│       └── scripts/           # seed-admin
├── docs/                      # Design & architecture documentation
└── README.md
```

---

## API Overview

Base URL: `/api/v1` (auth is mounted at `/api/auth`).

| Module | Key Endpoints |
|---|---|
| Auth | `POST /api/auth/sign-up/email`, `POST /api/auth/sign-in/email`, `GET /api/auth/get-session`, `GET /api/auth/token` |
| Branches | `GET /branches`, `GET /branches/active`, `GET /branches/:id`, `POST /branches`*, `PUT /branches/:id`*, `DELETE /branches/:id`* |
| Parcels (customer) | `GET /parcels`, `GET /parcels/:id`, `POST /parcels`, `POST /parcels/:id/cancel`, `POST /parcels/:id/payments` |
| Payments | `GET /me/payments`, `GET /me/payments/:id`; SSLCommerz callbacks: `GET /payments/sslcommerz/success`, `/fail`, `/cancel`, `POST /payments/sslcommerz/ipn` |
| Public Tracking | `GET /public/tracking/:trackingId` |
| Operator | `GET /operator/branch`, `GET /operator/parcels`, `GET /operator/parcels/:id`, `POST /operator/parcels/:id/{receive,dispatch,arrive,out-for-delivery,deliver,delivery-failed}` |
| Admin | `GET /admin/reports/overview`, `GET /admin/parcels`, `GET /admin/payments`, `GET/POST /admin/operators`, `POST /admin/operators/:id/{deactivate,reactivate,reassign}`, `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users/:id/{ban,unban,role,revoke-sessions}` |

\* Admin only.

> Most `/api/v1/*` routes require a Bearer JWT obtained from `GET /api/auth/token`. Operator and Admin routes are additionally role-guarded.

---

## Getting Started

### Prerequisites

- Node.js 20+
- MongoDB (Atlas or a local replica set — transactions require a replica set)
- SSLCommerz sandbox credentials (for testing prepaid payments)

### 1. Clone the Repository

```bash
git clone https://github.com/sojib-fullstack-dev/Parcel-Pro-Full-Stack.git
cd Parcel-Pro-Full-Stack
```

### 2. Setup the Server

```bash
cd parcelpro-server
npm install
cp .env.example .env    # then fill in the values below
npm run dev
```

The API runs on `http://localhost:8000` by default.

Seed the first admin account (reads `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` from `.env`):

```bash
npm run seed:admin
```

### 3. Setup the Client

```bash
cd parcelpro-client
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

---

## Environment Variables

### Server (`parcelpro-server/.env`)

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | MongoDB connection string (replica set) |
| `BETTER_AUTH_SECRET` | Yes | Secret used by Better Auth |
| `BETTER_AUTH_URL` | No | Public API origin (also JWT issuer); defaults to `http://localhost:8000` |
| `CLIENT_URL` | No | Public client origin for CORS/trusted origins; defaults to `http://localhost:3000` |
| `PORT` | No | Server port; defaults to `8000` |
| `NODE_ENV` | No | `development` by default |
| `SSLCOMMERZ_STORE_ID` | Yes | SSLCommerz store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | Yes | SSLCommerz store password |
| `SSLCOMMERZ_IS_SANDBOX` | No | `true` for sandbox, otherwise production |
| `SSLCOMMERZ_SUCCESS_URL` | Yes | Payment success callback URL |
| `SSLCOMMERZ_FAIL_URL` | Yes | Payment failure callback URL |
| `SSLCOMMERZ_CANCEL_URL` | Yes | Payment cancel callback URL |
| `SSLCOMMERZ_IPN_URL` | Yes | Server-to-server IPN URL |
| `ADMIN_NAME` | Seed only | Admin display name for `seed:admin` |
| `ADMIN_EMAIL` | Seed only | Admin email for `seed:admin` |
| `ADMIN_PASSWORD` | Seed only | Admin password for `seed:admin` (min 8 chars) |

### Client (`parcelpro-client/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | API origin, e.g. `http://localhost:8000` |
| `BACKEND_URL` | Server-side API origin used by Next.js rewrites and server fetches in production |
| `NEXT_PUBLIC_APP_URL` | Public client origin, e.g. `https://parcelpro-courier.vercel.app` |

---

## Scripts

### Server (`parcelpro-server`)

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with `nodemon` + `tsx` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled server |
| `npm run type-check` | TypeScript check without emitting |
| `npm run seed:admin` | Create or promote an admin account |

### Client (`parcelpro-client`)

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

---

## Deployment

Both apps are deployed separately on Vercel.

| Project | Root Directory | Production URL |
|---|---|---|
| `parcelpro-client` | `parcelpro-client` | https://parcelpro-courier.vercel.app |
| `parcelpro-server` | `parcelpro-server` | https://parcelpro-server-eight.vercel.app |

### Updating Production

**Option 1 — Git push (if Git auto-deploy is connected):**

```bash
git add .
git commit -m "your message"
git push origin main
```

**Option 2 — Vercel CLI:**

```bash
cd parcelpro-client
vercel --prod --yes

cd ../parcelpro-server
vercel --prod --yes
```

**Option 3 — Vercel Dashboard:** Project → **Deployments** → Redeploy a build to Production.

> For production, set the server's `CLIENT_URL` to the client origin and `BETTER_AUTH_URL` to the API origin. Set the client's `BACKEND_URL` to the API origin and `NEXT_PUBLIC_APP_URL` to the client origin.

---

## Security Notes

- **Operator branch scope** is resolved from the live database user record on every request (`getOperatorContext`). A reassigned operator immediately loses access to the old branch, and a deactivated branch fails closed with `BRANCH_INACTIVE`.
- **JWT** tokens are short-lived (15 minutes) and verified via the Better Auth JWKS endpoint (`EdDSA`).
- **Sessions** live in HTTP-only cookies owned by Better Auth; the browser proxy pattern keeps them on the client domain.
- **Payments** are verified server-to-server; success redirects alone never mark a parcel paid.
- **Pricing** is recalculated on the server for every booking.

---

## Known Limitations / Roadmap

- Deactivating a destination branch while a parcel is already `IN_TRANSIT` leaves the parcel parked in transit (fail-closed); there is currently no automatic reroute — recovery is an admin reactivation.
- Direct branch-to-branch routing only (no intermediate hub routing).
- `RETURNED` status is reserved and not implemented.
- Email verification is disabled; accounts are active immediately after sign-up.
- No real-time push/websocket updates or SMS notifications.

---

## Documentation

Design and architecture notes live in [`docs/`](docs/):

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Design](docs/API_DESIGN.md)
- [Authentication & Authorization](docs/AUTHENTICATION_AND_AUTHORIZATION.md)
- [Parcel Workflow](docs/PARCEL_WORKFLOW.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Technical Decisions](docs/TECHNICAL_DECISIONS.md)

---

## Author

**Samiul Hasan Sojib**
- GitHub: [@sojib-fullstack-dev](https://github.com/sojib-fullstack-dev)
- Live: [parcelpro-courier.vercel.app](https://parcelpro-courier.vercel.app)
