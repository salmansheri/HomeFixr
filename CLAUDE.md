# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

HomeFixr is a home-services marketplace (plumber, electrician, carpenter): customers book nearby verified workers, Android first, one launch town. The product plan and scope live in `homefixr-development-milestones.md`. Check it before starting a feature, and treat anything outside Milestones 0–6 as out of scope unless told otherwise.

Monorepo (git root is `D:\HomeFixr`, branch `main`):

- `backend/`: Spring Boot modular monolith (the API)
- `frontend/`: Expo mobile app (customer and worker roles in one app)
- `admin/`: Next.js admin panel
- `.github/workflows/`: one CI workflow per app, path-filtered (`backend.yml`, `frontend.yml`, `admin.yml`)

Ports in local dev: backend **8090**, Expo/Metro 8081, admin 3000, Grafana 3001, and the compose Postgres/Redis on host ports **5433/6380**. The dev machine already runs an Oracle listener on 8080 and a native PostgreSQL and Redis on 5432/6379, so don't move anything back to the default ports.

## UI work (required)

Any UI development or change in `frontend/` (mobile app) or `admin/` (admin panel) must go through the **impeccable** skill (`.claude/skills/impeccable`): new screens, restyles, layout and copy changes, and small refinements alike. Follow its setup (run its `context` step and read `reference/craft-floor.md` before editing UI) and keep `PRODUCT.md` as the product truth it reads. Purely non-visual changes (API calls, data hooks, server actions with no rendered output) don't need it.

## Backend (`backend/`)

Spring Boot 4.2, Java 25, Maven wrapper, package `com.homefixr.backend`.

```powershell
cd backend
.\mvnw.cmd spring-boot:run      # starts compose.yaml services too
.\mvnw.cmd -DskipTests package  # build jar
```

`JAVA_HOME` must point at the JDK root (`C:\Program Files\Java\jdk-25.0.3`), not its `bin` folder, or `mvnw` refuses to run.

- **Docker is required.** `spring-boot-docker-compose` starts `compose.yaml` (PostGIS `postgis/postgis:17-3.5`, Redis, `grafana/otel-lgtm`) and wires up the datasource and Redis connections itself. `application.yaml` has no connection URLs on purpose. The containers keep running after the app stops (`lifecycle-management: start-only`).
- **Modules** are top-level packages: `auth`, `users`, `workers`, `catalog`, `bookings`, `payments`, `notifications`, plus `common` for cross-cutting infrastructure only. A module exposes public services from its top-level package; sub-packages are internal to it.
- **Schema** changes go only through Flyway migrations (`src/main/resources/db/migration`, `V<n>__name.sql`). Hibernate runs with `ddl-auto: validate`, so entities must match the migrations.
- **Errors**: throw `ApiException` / `NotFoundException` (in `common.error`) with an `ErrorCode`. `GlobalExceptionHandler` turns every error, Spring's own included, into an RFC 9457 problem+json body with a `code` property (and `errors[]` for validation). Clients switch on `code`, never on the message.
- **Security** (`common.config.SecurityConfig`): stateless OAuth2 resource server with HS256 JWTs. Public routes are listed explicitly (`/api/v1/system/**`, `/api/v1/auth/**`, catalog reads (`GET /api/v1/categories/**`, `GET /api/v1/services/**`), health, OpenAPI); `/api/v1/admin/**` needs the ADMIN role; everything else needs a signed-in user. Roles and account status are loaded from the DB on every request (`UserJwtAuthenticationConverter`), so role changes and suspensions apply immediately. Controllers take a `UserAuthentication` parameter for the caller. CORS covers `/api/**` for the origins in `homefixr.cors.allowed-origins`.
- **Auth** (`auth` module): phone OTP. `POST /auth/otp/request` → `/auth/otp/verify` returns a 15-minute access token and a 30-day refresh token. Refresh tokens rotate on `/auth/refresh`; reusing an old one revokes all of that user's sessions. OTP codes, cooldowns and rate limits live in Redis. In dev (`!prod` profile) no SMS is sent: the code is logged and is always `123456` (`HOMEFIXR_AUTH_OTP_FIXED_CODE`). Phones in `HOMEFIXR_AUTH_ADMIN_PHONES` (dev default `+919999999999`) get the ADMIN role at startup. `prod` refuses to start with the dev JWT secret.
- **Catalog and search** (Milestone 2): admins manage categories and services (base price in INR, per visit or per hour) under `/api/v1/admin/categories|services`; slugs are derived from the name and never change, and anything referenced is hidden (`active: false`) rather than deleted. `GET /api/v1/workers/nearby` is a PostGIS query (`workers.internal.NearbyWorkerQuery`): approved, available, active workers with the service's category whose own `service_radius_km` covers the point, nearest first. Workers switch availability with `PUT /api/v1/workers/me/availability` (approved only; rejection or re-review switches them off). The ratings aggregate (`rating_sum`, `rating_count` on `worker_profiles`) is fed by `WorkerService.recordRating`, for reviews in Milestone 4.
- **Files** (`common.files`): `POST /api/v1/files?kind=` (multipart, 5 MB, type checked by magic bytes) stores to local disk under `backend/data/uploads` (gitignored). ID documents are visible only to their owner and admins; others get 404.
- **Response DTOs**: schemas named `*Response`, `*View` or `*Summary` have every field marked required in OpenAPI (`OpenApiConfig`), so generated client types aren't all optional. Mark nullable fields with `@Schema(types = {"string", "null"})`.
- **OpenAPI**: the spec is at `/v3/api-docs` (only `/api/**` paths) and the UI at `/swagger-ui.html`. The spec is the contract that the mobile client types are generated from.

## Mobile app (`frontend/`)

@frontend/AGENTS.md

Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6 (strict), Expo Router with `typedRoutes` and `reactCompiler` turned on.

```powershell
cd frontend
npx expo start
npm run lint
npm run typecheck
npm run api:types   # regenerate src/lib/api/schema.d.ts from the running backend (port 8090)
```

- **API layer** (`src/lib/api/`): `client.ts` is an `openapi-fetch` client typed by the generated `schema.d.ts`; call it as `api.GET('/api/v1/...')`. Middleware turns every non-2xx response or network failure into an `ApiError` (`errors.ts`) with the backend's `code`, so callers only handle success. Use `toUserMessage(err)` for display text. After any backend endpoint change, rerun `npm run api:types` and commit the schema. It runs `openapi-typescript` through `npx` because that package doesn't support TS 6 yet.
- **Base URL** (`config.ts`): `EXPO_PUBLIC_API_URL` if set (put it in `.env.local`; it's required for non-dev builds). Otherwise, in dev, the host Metro runs on plus port 8090, so physical phones on the LAN, emulators and web all work without config.
- **Session** (`src/lib/auth/`): `session-store.ts` keeps the access token in memory and the refresh token in SecureStore (localStorage on web), refreshes single-flight, and exposes `loading | signedOut | offline | signedIn` via `useSession()`. `client.ts` adds the bearer token and retries once after a 401. Routing is guarded with `Stack.Protected` in `src/app/_layout.tsx`; `src/app/index.tsx` only redirects to the right start screen (`/welcome`, `/choose-role`, `/home`).
- **Maps**: `components/location/location-picker.tsx` uses react-native-maps (Google provider, works in Expo Go without a key); the `.web.tsx` variant falls back to GPS / town centre. A Google Maps API key is needed before store builds.
- **Data fetching**: React Query (`src/lib/query-client.ts`) retries network and 5xx errors, never 4xx. Feature hooks live in `src/features/<feature>/` (for example `use-system-health.ts`). Screens render `LoadingState` / `ErrorState` / `EmptyState` from `components/ui/state-views.tsx`.
- **Design system**: tokens are in `src/constants/theme.ts` (`Colors` light/dark, `Spacing`, `Radius`, `MinTouchTarget`). Components read colors via `useTheme()`. Primitives live in `src/components/ui/` (`Button`, `Input`, `Card`) and text goes through `ThemedText`. Don't hardcode colors or spacing in screens. `primary` is a placeholder until the brand is decided.
- The web build is `web.output: "single"` (SPA). Server output made Metro run out of memory, and the app is Android-first.
- Path alias `@/*` → `src/*`. `.web.ts(x)` files are web-only variants of the same module.

## Admin (`admin/`)

Next.js 16 (App Router, Tailwind 4, TypeScript). Read `admin/AGENTS.md`: this Next.js version differs from training data, so check `admin/node_modules/next/dist/docs/` before writing Next code.

```powershell
cd admin
npm run dev
npm run lint
npx tsc --noEmit
```

Backend calls happen server-side in `src/lib/api.ts` (`server-only`), using `HOMEFIXR_API_URL` (default `http://localhost:8090`).

- **Auth**: staff sign in with phone OTP (same backend endpoints); only ADMIN accounts are accepted. Tokens live in httpOnly cookies (`hf_access`, `hf_refresh`), never in browser JS. `src/proxy.ts` (Next 16's renamed middleware) refreshes tokens before rendering, since pages can't set cookies, and redirects signed-out visitors to `/login`.
- **Cache Components** is on: anything reading cookies, `params` or `searchParams` must sit inside a `<Suspense>` boundary, or the build fails.
- Restricted files (ID documents) are shown via the `/files/[id]` route handler, which streams them from the backend with the admin's token.
- **Theme**: light and dark, following the OS unless the admin picks one in the header switch (saved in localStorage, applied before first paint). Colours are semantic tokens in `src/app/globals.css` defined with `light-dark()` (`bg-canvas`, `bg-surface`, `text-ink-muted`, `border-line`, `bg-accent`, `text-danger`, …). Use those, not raw `zinc-*`/`red-*` classes, so both themes stay correct.

## Known gaps / decisions

- **AI chatbot** (Milestone 5): Spring AI was removed from the scaffold. Add the model provider back then, behind a single model interface (Claude first, swappable for Ollama), as the plan says.
- **Booking** (Milestone 3) is a state machine: REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED / CANCELLED. Dispatch is broadcast with first-accept-wins and must be concurrency-safe.
- **Tests**: none for now, by the user's choice. Check work by compiling, linting, typechecking and running the apps.
