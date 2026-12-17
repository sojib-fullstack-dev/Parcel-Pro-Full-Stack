# ParcelPro Repository Instructions

## Repository layout

This is a two-application repository, not a workspace/monorepo:

- `parcelpro-client/`: Next.js 16 App Router frontend using React 19, TypeScript, Tailwind CSS 4, Better Auth, and Shadcn-style components.
- `parcelpro-server/`: Express 5 REST API using TypeScript, ESM, Mongoose/MongoDB, and Better Auth.

The repository-level `docs/` directory is architecture and planning reference material. Several documents are marked proposed and may describe intended features that are not implemented yet; follow current code and package scripts when they differ.

## Setup and commands

Run package commands from the application directory they belong to.

### Client

```powershell
cd parcelpro-client
npm install
cp .env.example .env.local
npm run dev
```

- `NEXT_PUBLIC_API_URL` points to the Express API and defaults to `http://localhost:8000`.
- `npm run dev` starts Next.js on port 3000.
- `npm run build` creates a production Next.js build.
- `npm run start` serves the production build.
- `npm run lint` runs the full ESLint configuration.
- To lint one file: `npm run lint -- src/app/page.tsx`

The client has no test script or test suite currently configured.

### Server

```powershell
cd parcelpro-server
npm install
# Create parcelpro-server/.env with DATABASE_URL and BETTER_AUTH_SECRET.
npm run dev
```

- `npm run dev` runs `tsx src/server.ts` through Nodemon.
- `npm run build` emits compiled JavaScript to `dist/`.
- `npm start` runs `dist/server.js` and requires a prior build.
- `npm run type-check` runs `tsc --noEmit`.
- `npm run seed:admin` runs `src/scripts/seed-admin.ts`.

Required server environment variables are validated in `src/config/env.ts`: `DATABASE_URL` and `BETTER_AUTH_SECRET`. Optional values default to `PORT=8000`, `BETTER_AUTH_URL=http://localhost:8000`, `NODE_ENV=development`, and `CLIENT_URL=http://localhost:3000`.

The server currently has no lint script and `npm test` is a placeholder that exits with an error. There is no single-test command until a test runner is added.

Before changes, run the smallest relevant check:

- Client build/type/lint: `npm run lint -- <changed-files>` or `npm run build`
- Server: `npm run type-check`, then `npm run build`

## Runtime architecture

### Client

The Next.js App Router source is under `src/app/`.

- Public pages live in the root route tree.
- Authentication pages are under `src/app/(auth)/`.
- Role dashboards are under `src/app/dashboard/{customer,operator,admin}/`.
- `src/app/dashboard/layout.tsx` requires a session.
- Each role layout additionally calls `requireRole(...)` and supplies the role-specific shell/navigation.
- Shared UI is under `src/components/`, API/domain helpers are under `src/lib/`, and route navigation metadata is in `src/lib/dashboard-nav.ts`.
- Use `@/*` imports for `src/*` paths.

Authentication and API access is centralized:

- `src/lib/auth/client.ts` is the browser Better Auth client.
- `src/lib/auth/server.ts` resolves the Better Auth session on the server and enforces dashboard roles.
- `src/lib/api-client.ts` obtains short-lived bearer JWTs from the API for protected REST calls.
- Domain API helpers such as `src/lib/parcels.ts`, `payments.ts`, `users.ts`, and `operator.ts` build endpoint URLs and read the success/error envelope.

When a Server Component or Server Action calls Express, it must forward the incoming cookie explicitly. Do not rely on Next.js server `fetch` to forward browser cookies automatically.

### Server

The Express application assembly is in `src/app.ts`; `src/server.ts` connects MongoDB, initializes auth, and listens.

- `/api/auth/*` is Better Auth and must be mounted before `express.json()`.
- `/api/v1` routes are registered centrally in `src/routes/index.ts`.
- Domain modules live in `src/modules/<domain>/` and generally separate:
  - `*.route.ts`: Express path and middleware mapping
  - `*.controller.ts`: HTTP request/response handling
  - `*.service.ts`: business rules and persistence
  - `*.model.ts`: Mongoose schema/model
  - `*.interface.ts`: domain TypeScript types
- `src/modules/auth/auth.middleware.ts` verifies bearer JWTs against Better Auth JWKS, reloads live user state, and attaches `req.user`.
- `src/middlewares/globalErrorHandler.ts` converts validation, duplicate-key, cast, JSON, and application errors to the API error shape.

Database connections and auth initialization are separate: MongoDB must connect before `initAuth()` creates the Better Auth instance.

## API and authentication conventions

- REST endpoints are versioned under `/api/v1`; Better Auth owns `/api/auth/*`.
- Protected REST calls use `Authorization: Bearer <jwt>`, while auth session calls use HTTP-only cookies with `credentials: "include"`.
- Browser code must not store or read the Better Auth session token.
- Route middleware uses coarse guards: `requireAuth` followed by `requireRole("CUSTOMER" | "OPERATOR" | "ADMIN")`.
- Ownership and branch scope are service/query concerns, not UI concerns. Customer queries must include `customerId`; operator queries must derive branch scope from the live `req.user.branchId`, never from request input.
- API success responses use `{ success: true, data }`. Error responses use `{ success: false, message }` and, for newer routes, `{ success: false, error: { code, message } }`.
- `/api/v1` responses set `Cache-Control: no-store`.
- Better Auth collection ownership must remain in the auth library. Application code reads the Better Auth `user` collection but does not model or write credentials as application users.

## Domain conventions

- Parcel state changes are explicit action endpoints such as receive, dispatch, arrive, out-for-delivery, deliver, and cancel; do not accept a client-supplied raw status.
- Parcel transitions must enforce the current state and actor scope and should use atomic conditional updates.
- COD delivery and its COD payment record must be handled together; a COD parcel is not delivered until the recorded tendered amount satisfies `totalPayable`.
- Server code is the source of truth for pricing, payment status, ownership, branch scope, and state transitions.
- Public tracking is a sanitized projection and must not expose identities, addresses, phone numbers, payment details, or internal IDs.
- Historical tracking and audit records are append-only.
- SSLCommerz browser redirects are UX only. Only server-to-server validation/IPN processing may confirm or change payment state.
- Money is integer BDT and weight is integer grams in the implemented domain model. Do not introduce floating-point currency/weight calculations.

## TypeScript and Next.js conventions

- Keep server TypeScript in strict NodeNext/ESM mode. Relative imports in `parcelpro-server/src` use `.js` extensions, matching the emitted ESM module layout.
- The client uses the `@/*` alias and strict TypeScript.
- The installed Next.js version has breaking or newly introduced conventions. Before changing framework APIs or file structure, read the relevant guide in `parcelpro-client/node_modules/next/dist/docs/` rather than relying on older Next.js assumptions.
- `next.config.ts` enables the React compiler and agent feedback. Preserve those settings unless the task explicitly changes framework behavior.
- The existing Next.js `AGENTS.md` is generated guidance for this installed Next.js version and must be kept aligned with future Next.js upgrades.

## Documentation and change boundaries

- Treat `docs/PROJECT_OVERVIEW.md`, `docs/PARCEL_WORKFLOW.md`, `docs/API_DESIGN.md`, `docs/AUTHENTICATION_AND_AUTHORIZATION.md`, `docs/DATABASE_SCHEMA.md`, `docs/SYSTEM_ARCHITECTURE.md`, and `docs/TECHNICAL_DECISIONS.md` as planning contracts.
- They contain proposed alternatives and open decisions. Do not silently implement or remove a documented open decision without checking whether the codebase already establishes a competing convention.
