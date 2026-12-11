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
- **Security** (`common.config.SecurityConfig`): stateless; public routes are listed explicitly (`/api/v1/system/**`, health, OpenAPI) and everything else needs auth. JWT validation arrives in Milestone 1, so until then protected routes return 401. CORS covers `/api/**` for the origins in `homefixr.cors.allowed-origins`.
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

## Known gaps / decisions

- **AI chatbot** (Milestone 5): Spring AI was removed from the scaffold. Add the model provider back then, behind a single model interface (Claude first, swappable for Ollama), as the plan says.
- **Booking** (Milestone 3) is a state machine: REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED / CANCELLED. Dispatch is broadcast with first-accept-wins and must be concurrency-safe.
- **Tests**: none for now, by the user's choice. Check work by compiling, linting, typechecking and running the apps.
