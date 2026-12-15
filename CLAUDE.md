# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

HomeFixr is a home-services marketplace (plumber, electrician, carpenter): customers book nearby verified workers, Android first, one launch town. The product plan and scope live in `homefixr-development-milestones.md`. Check it before starting a feature, and treat anything outside Milestones 0–6 as out of scope unless told otherwise.

Ports in local dev: backend **8090**, Expo/Metro 8081, admin 3000, Grafana 3001, and the compose Postgres/Redis/RabbitMQ on host ports **5433/6380/5673** (RabbitMQ management UI **15673**). The dev machine already runs an Oracle listener on 8080 and a native PostgreSQL and Redis on 5432/6379, so don't move anything back to the default ports.

## UI work (required)

Any UI development or change in `frontend/` (mobile app) or `admin/` (admin panel) must go through the **impeccable** skill (`.claude/skills/impeccable`): new screens, restyles, layout and copy changes, and small refinements alike. Follow its setup (run its `context` step and read `reference/craft-floor.md` before editing UI) and keep `PRODUCT.md` as the product truth it reads. Purely non-visual changes (API calls, data hooks, server actions with no rendered output) don't need it.

## Backend (`backend/`)

```powershell
cd backend
.\mvnw.cmd spring-boot:run      # starts compose.yaml services too
.\mvnw.cmd -DskipTests package  # build jar
```

`JAVA_HOME` must point at the JDK root (`C:\Program Files\Java\jdk-25.0.3`), not its `bin` folder, or `mvnw` refuses to run.

- **Docker is required.** `spring-boot-docker-compose` starts `compose.yaml` (PostGIS `postgis/postgis:17-3.5`, Redis, `rabbitmq:4-management`, `grafana/otel-lgtm`) and wires up the datasource and Redis connections itself. `application.yaml` has no connection URLs on purpose, except `spring.rabbitmq.port: 5673`: when some compose services are already running, compose support skips startup and Spring would fall back to localhost:5672, which is another project's broker on this machine. The containers keep running after the app stops (`lifecycle-management: start-only`).
- **Modules** are top-level packages: `auth`, `users`, `workers`, `catalog`, `bookings`, `payments`, `notifications`, plus `common` for cross-cutting infrastructure only. A module exposes public services from its top-level package; sub-packages are internal to it.
- **Schema** changes go only through Flyway migrations (`src/main/resources/db/migration`, `V<n>__name.sql`). Hibernate runs with `ddl-auto: validate`, so entities must match the migrations.
- **Errors**: throw `ApiException` / `NotFoundException` (in `common.error`) with an `ErrorCode`. `GlobalExceptionHandler` turns every error, Spring's own included, into an RFC 9457 problem+json body with a `code` property (and `errors[]` for validation). Clients switch on `code`, never on the message.
- **Security** (`common.config.SecurityConfig`): stateless OAuth2 resource server with HS256 JWTs. Public routes are listed explicitly (`/api/v1/system/**`, `/api/v1/auth/**`, catalog reads (`GET /api/v1/categories/**`, `GET /api/v1/services/**`), health, OpenAPI); `/api/v1/admin/**` needs the ADMIN role; everything else needs a signed-in user. Roles and account status are loaded from the DB on every request (`UserJwtAuthenticationConverter`), so role changes and suspensions apply immediately. Controllers take a `UserAuthentication` parameter for the caller. CORS covers `/api/**` for the origins in `homefixr.cors.allowed-origins`.
- **Auth** (`auth` module): phone OTP. `POST /auth/otp/request` → `/auth/otp/verify` returns a 15-minute access token and a 30-day refresh token. Refresh tokens rotate on `/auth/refresh`; reusing an old one revokes all of that user's sessions. OTP codes, cooldowns and rate limits live in Redis. In dev (`!prod` profile) no SMS is sent: the code is logged and is always `123456` (`HOMEFIXR_AUTH_OTP_FIXED_CODE`). Phones in `HOMEFIXR_AUTH_ADMIN_PHONES` (dev default `+919999999999`) get the ADMIN role at startup. `prod` refuses to start with the dev JWT secret.
- **Catalog and search** (Milestone 2): admins manage categories and services (base price in INR, per visit or per hour) under `/api/v1/admin/categories|services`; slugs are derived from the name and never change, and anything referenced is hidden (`active: false`) rather than deleted. `GET /api/v1/workers/nearby` is a PostGIS query (`workers.internal.NearbyWorkerQuery`): approved, available, active workers with the service's category whose own `service_radius_km` covers the point, nearest first. Workers switch availability with `PUT /api/v1/workers/me/availability` (approved only; rejection or re-review switches them off). The ratings aggregate (`rating_sum`, `rating_count` on `worker_profiles`) is fed by `WorkerService.recordRating`, for reviews in Milestone 4.
- **Files** (`common.files`): `POST /api/v1/files?kind=` (multipart, 5 MB, type checked by magic bytes) stores to local disk under `backend/data/uploads` (gitignored). ID documents are visible only to their owner and admins; others get 404.
- **Bookings** (Milestone 3, `bookings` module): states REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED / CANCELLED; every change is a row in `booking_events` (the timeline). Bookings are ASAP or for a 2-hour slot (`BookingSlots`, IST, `homefixr.bookings.slots`); a customer has at most 3 active. Dispatch (`bookings.internal.Dispatcher`) runs in rounds: each round offers the booking to every free nearby candidate (`booking_offers`), and a TTL wait queue dead-letters back a timeout that starts the next round (ASAP 60 s × 3, scheduled 10 min × 6); when rounds run out the booking is cancelled by SYSTEM. Accept is first-wins: Redis `SETNX booking:accept:{id}` and then a pessimistic row lock; losers get `BOOKING_TAKEN`, late answers `OFFER_EXPIRED`. Workers advance one step at a time; customers can cancel until ON_THE_WAY, workers with a reason until IN_PROGRESS; admins can cancel or reassign any open booking (`/api/v1/admin/bookings`). Offers show the area, never the exact address.
- **RabbitMQ**: the starter is `spring-boot-starter-rabbitmq` (`spring-boot-starter-amqp` in Boot 4 is the generic AMQP 1.0 client and has no `RabbitTemplate`). `homefixr.dispatch` (direct) carries rounds and timeouts; `homefixr.bookings` (topic, `booking.<type>`) carries `BookingMessage` events, published after commit. Listeners retry 3 times, then go to `homefixr.dead.letters`. Consumers are idempotent (stale rounds are ignored; pushes dedupe on a Redis key).
- **Notifications** (`notifications` module): `PUT/DELETE /api/v1/me/push-token` stores Expo push tokens; `BookingPushListener` sends a push per event through the Expo push API when `HOMEFIXR_PUSH_EXPO_ENABLED=true` (otherwise pushes are only logged). Real-time updates go over a WebSocket at `/ws/v1/events`: the client's first message is `{"type":"auth","token":"<access token>"}` (browsers can't set headers on sockets), and the server then sends `{type, bookingId, status, at}` for that user's bookings (admins get every booking event). Each instance binds its own anonymous queue to `booking.*`.
- **Payments** (Milestone 4, `payments` module): customers pay after COMPLETED. Online goes through a Razorpay **payment link** (hosted checkout, UPI and cards, no native SDK): `POST /bookings/{id}/payment/link`, confirmed by the HMAC-signed browser callback or the signed `payment_link.paid` webhook (both public under `/api/v1/payments/razorpay/**`, idempotent). Cash: the worker confirms with `POST /worker/jobs/{id}/cash-received`. Amount is the base price, or base price × hours from start to completion rounded up (min 1). Commission (`platform_settings`, admin-editable, 15% default) is fixed at payment time. `worker_ledger` holds signed entries (EARNING, COMMISSION, REFUND, PAYOUT, SETTLEMENT); the balance is their sum. Admins refund part or all (`/api/v1/admin/payments/{id}/refunds`) and record payouts (`/api/v1/admin/payouts/{workerId}`); payouts move money outside the app. Without `HOMEFIXR_RAZORPAY_KEY_ID` a local stand-in serves a test checkout page and no money moves; live keys are refused outside `prod`, and `prod` refuses anything else. Payment changes publish `PAYMENT_UPDATED` booking messages.
- **Reviews** (`bookings` module): `POST /bookings/{id}/review`, customer only, once, after COMPLETED; feeds `WorkerService.recordRating`. `GET /workers/{id}/reviews` lists them.
- **Support and chatbot** (Milestone 5, `support` module): `/api/v1/support/**`. The bot runs on Ollama (`ollama` service in `compose.yaml`, model `qwen2.5:1.5b`, pulled once with `docker compose exec ollama ollama pull qwen2.5:1.5b`; config `homefixr.ai.*`) behind the `ChatModel` interface. Because the model is tiny, the backend does the reliable work: `Intent` keyword rules (English and Tamil) pick the topic; safety, "a person" and disputes open a ticket at once; `KnowledgeSearch` picks knowledge-base articles by word overlap; for booking/cancel/payment questions the user's own bookings and payments go into the prompt. The model answers only from those or says UNKNOWN; two misses in a row hand off to the team. Replies come in Tamil when the message has Tamil script. Limits: 30 messages per user per hour, a daily cap on model calls (`AI_UNAVAILABLE` then, and the app shows the FAQs), and knowledge-base-only answers cached in Redis for 6 hours (invalidated on any knowledge-base edit). Tickets (complaint, dispute, safety, other; from the chatbot, "Report a problem" or SOS) are handled in the admin support inbox.
- **Booking chat** (`bookings` module): `GET/POST /bookings/{id}/messages` between the customer and the assigned worker, sendable only while the job is active. Each message publishes a `CHAT_MESSAGE` booking message (live over the WebSocket, and a push without the text).
- **Privacy** (`privacy` module): `POST /me/consent` records the terms version (`PrivacyService.CURRENT_CONSENT_VERSION`, mirrored in the app's `CONSENT_VERSION`); `DELETE /me` anonymizes the account (phone replaced, name, email and addresses removed, sessions revoked through `UserDeletedEvent`), refused while bookings or jobs are open or a worker's balance isn't settled.
- **Cross-cutting filters** (`common.web`): `ApiRateLimitFilter` (240 calls a minute per user, 60 per IP signed out, `RATE_LIMITED`) and `AuditLogFilter` (every non-GET admin call into `admin_audit_log`). The admin dashboard numbers come from `dashboard` (read-only SQL across modules).
- **Response DTOs**: schemas named `*Response`, `*View` or `*Summary` have every field marked required in OpenAPI (`OpenApiConfig`), so generated client types aren't all optional. Mark nullable fields with `@Schema(types = {"string", "null"})`. A nullable reference to another schema uses `@Schema(nullable = true)` (an `OpenApiConfig` customizer rewrites it to `oneOf [ref, null]`); the referenced type must itself be named `*View`/`*Summary`/`*Response` to get required fields (hence `WorkerCardView`).
- **OpenAPI**: the spec is at `/v3/api-docs` (only `/api/**` paths) and the UI at `/swagger-ui.html`. The spec is the contract that the mobile client types are generated from.

## Mobile app (`frontend/`)

@frontend/AGENTS.md

```powershell
cd frontend
npx expo start
npm run lint
npm run typecheck
npm run api:types   # regenerate src/lib/api/schema.d.ts from the running backend (port 8090)
```

- **API layer** (`src/lib/api/`): `client.ts` is an `openapi-fetch` client typed by the generated `schema.d.ts`; call it as `api.GET('/api/v1/...')`. Middleware turns every non-2xx response or network failure into an `ApiError` (`errors.ts`) with the backend's `code`, so callers only handle success. Use `toUserMessage(err)` for display text. After any backend endpoint change, rerun `npm run api:types` and commit the schema. It runs `openapi-typescript` through `npx` because that package doesn't support TS 6 yet.
- **Base URL** (`config.ts`): `EXPO_PUBLIC_API_URL` if set (put it in `.env.local`; it's required for non-dev builds). Otherwise, in dev, the host Metro runs on plus port 8090, so physical phones on the LAN, emulators and web all work without config.
- **Session** (`src/lib/auth/`): `session-store.ts` keeps the access token in memory and the refresh token in SecureStore (localStorage on web), refreshes single-flight, and exposes `loading | signedOut | offline | signedIn` via `useSession()`. `lib/api/client.ts` adds the bearer token and retries once after a 401. Routing is guarded with `Stack.Protected` in `src/app/_layout.tsx`; `src/app/index.tsx` only redirects to the right start screen (`/welcome`, `/choose-role`, `/home`).
- **Maps**: `components/location/location-picker.tsx` uses react-native-maps (Google provider, works in Expo Go without a key); the `.web.tsx` variant falls back to GPS / town centre. A Google Maps API key is needed before store builds.
- **Data fetching**: React Query (`src/lib/query-client.ts`) retries network and 5xx errors, never 4xx. Feature hooks live in `src/features/<feature>/` (for example `use-system-health.ts`). Screens render `LoadingState` / `ErrorState` / `EmptyState` from `components/ui/state-views.tsx`.
- **Live updates and offline** (Milestone 3): `lib/realtime.ts` keeps the WebSocket open while signed in and invalidates booking queries on each message; booking hooks (`features/bookings/hooks.ts`) poll only while the socket is down. `lib/network.ts` feeds expo-network into React Query's `onlineManager`, and `Screen` shows an offline banner. `lib/push.ts` registers the push token and opens `data.url` when a notification is tapped (`/bookings/[id]`, `/offers/[id]`, `/jobs/[id]`).
- **Design system**: tokens are in `src/constants/theme.ts` (`Colors` light/dark, `Spacing`, `Radius`, `MinTouchTarget`). Components read colors via `useTheme()`. Primitives live in `src/components/ui/` (`Button`, `Input`, `Card`) and text goes through `ThemedText`. Don't hardcode colors or spacing in screens. `primary` is a placeholder until the brand is decided.
- The web build is `web.output: "single"` (SPA). Server output made Metro run out of memory, and the app is Android-first.
- Path alias `@/*` → `src/*`. `.web.ts(x)` files are web-only variants of the same module.

## Admin (`admin/`)

Read `admin/AGENTS.md`: this Next.js version differs from training data, so check `admin/node_modules/next/dist/docs/` before writing Next code.

```powershell
cd admin
npm run dev
npm run lint
npx tsc --noEmit
```

Backend calls happen server-side in `src/lib/api.ts` (`server-only`), using `HOMEFIXR_API_URL` (default `http://localhost:8090`).

- **Auth**: staff sign in with phone OTP (same backend endpoints); only ADMIN accounts are accepted. Tokens live in httpOnly cookies (`hf_access`, `hf_refresh`), never in browser JS. `src/proxy.ts` (Next 16's renamed middleware) refreshes tokens before rendering, since pages can't set cookies, and redirects signed-out visitors to `/login`.
- **Cache Components** is on: anything reading cookies, `params` or `searchParams` must sit inside a `<Suspense>` boundary, or the build fails.
- Bookings (`/bookings`, `/bookings/[id]`): list by status, detail with timeline and dispatch offers, and a manage panel to reassign (nearby candidates) or cancel with a reason. Both pages update live: `/events` is a Server-Sent Events route that holds the backend WebSocket with the admin's cookie token (Next route handlers can't upgrade to WebSocket, and the browser never sees the token) and relays each event; `live-refresh.tsx` calls `router.refresh()` on matching events and polls every 15 s only while the stream is down.
- Payments (`/payments`, `/payments/[id]`): all-time totals, the commission setting, the payment list by status, and a refund form on each payment. Payouts (`/payouts`, `/payouts/[workerId]`): worker balances, each worker's ledger, and a form to record money moved outside the app (payout or settlement). Forms are server actions that call `refresh()`.
- Support (`/support`, `/support/[id]`, `/support/knowledge`): chatbot metrics, the ticket inbox with the chat transcript, assign and resolve (the resolution is shown to the user), the knowledge-base editor and the questions the bot couldn't answer. The home page (`/`) is the dashboard: bookings, money, workers and support at a glance, with the last 14 days.
- Restricted files (ID documents) are shown via the `/files/[id]` route handler, which streams them from the backend with the admin's token.
- **Theme**: light and dark, following the OS unless the admin picks one in the header switch (saved in localStorage, applied before first paint). Colours are semantic tokens in `src/app/globals.css` defined with `light-dark()` (`bg-canvas`, `bg-surface`, `text-ink-muted`, `border-line`, `bg-accent`, `text-danger`, …). Use those, not raw `zinc-*`/`red-*` classes, so both themes stay correct.

## Known gaps / decisions

- **Chatbot model**: a tiny local model (`qwen2.5:1.5b`) on purpose, running on the CPU, so replies take seconds and its Tamil is weak. Hosted Claude can replace it by implementing `ChatModel`.
- **Push on phones** needs a development build (Expo Go on Android has no remote push since SDK 53; the EAS `projectId` is already in `app.json`); until then `lib/push.ts` skips registration in Expo Go and the app relies on the WebSocket plus polling.
- **Eclipse compiler**: an IDE on this machine also compiles into `backend/target/classes` and rejects some raw-generic code that javac accepts. Keep generics explicit, or a running backend can pick up a class with "Unresolved compilation problems".
- **Tests**: none for now, by the user's choice. Check work by compiling, linting, typechecking and running the apps.
