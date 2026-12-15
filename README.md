# HomeFixr

A home-services marketplace for one launch town. A customer picks a service (plumber, electrician or carpenter), verified workers nearby are offered the job, and the first to accept takes it. Both sides follow the booking from request to completion.

Android first. Customers and workers use the same mobile app; the HomeFixr team works from a separate web admin panel.

- Product truth: [PRODUCT.md](PRODUCT.md)
- Scope and roadmap: [homefixr-development-milestones.md](homefixr-development-milestones.md) (Milestones 0–3 are built; 4–6 are next)
- Working notes for contributors and coding agents: [CLAUDE.md](CLAUDE.md)

## Repository layout

| Folder | What it is | Stack |
| --- | --- | --- |
| [`backend/`](backend) | The API, a modular monolith | Spring Boot 4.2, Java 25, PostgreSQL + PostGIS, Redis, RabbitMQ |
| [`frontend/`](frontend) | Mobile app (customer and worker roles) | Expo SDK 58, React Native, TypeScript, Expo Router |
| [`admin/`](admin) | Admin panel | Next.js 16 (App Router), Tailwind 4, TypeScript |
| [`.github/workflows/`](.github/workflows) | CI, one workflow per app, path-filtered | GitHub Actions |

## What works today

- **Auth:** phone number + one-time code, JWT access and refresh tokens, roles CUSTOMER / WORKER / ADMIN.
- **Profiles:** customer addresses with a map pin; worker registration with skills, service area, photos and ID upload; admin approval queue.
- **Catalog and search:** admin-managed categories and services with base prices; "workers near me" via PostGIS; worker availability toggle.
- **Bookings:** ASAP or 2-hour slot bookings, round-based dispatch to nearby workers, first-to-accept wins, status timeline (REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED / CANCELLED), cancel and admin reassign.
- **Live updates:** WebSocket events to the app, Server-Sent Events in the admin panel, Expo push notifications (behind a flag).

## Prerequisites

- JDK 25 (`JAVA_HOME` set to the JDK root, not its `bin` folder)
- Docker (the backend starts its own Postgres, Redis, RabbitMQ and Grafana containers)
- Node.js and npm
- Android device with Expo Go, or an Android emulator

## Running locally

Start the backend first; the app and the admin panel both talk to it.

**1. Backend** (http://localhost:8090)

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

This brings up the containers in `backend/compose.yaml` and runs the Flyway migrations. API docs: http://localhost:8090/swagger-ui.html.

**2. Mobile app**

```powershell
cd frontend
npm install
npx expo start
```

Scan the QR code with Expo Go. In development the app finds the backend on the machine running Metro, so no config is needed. To point it elsewhere, copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_URL`.

**3. Admin panel** (http://localhost:3000)

```powershell
cd admin
npm install
npm run dev
```

The backend URL comes from `HOMEFIXR_API_URL` (default `http://localhost:8090`, see `admin/.env.example`).

### Signing in during development

No SMS is sent outside the `prod` profile: the one-time code is always `123456` and is also written to the backend log. The phone number `+919999999999` is made an admin at startup, so use it to sign in to the admin panel.

### Local ports

| Service | Port |
| --- | --- |
| Backend API | 8090 |
| Expo / Metro | 8081 |
| Admin panel | 3000 |
| Grafana (traces, metrics, logs; admin/admin) | 3001 |
| PostgreSQL | 5433 |
| Redis | 6380 |
| RabbitMQ (management UI on 15673, guest/guest) | 5673 |

These are deliberately off the default ports to avoid clashing with other services on the dev machine.

## Checks

There are no automated tests yet. Before pushing, build and lint each app you touched:

```powershell
cd backend; .\mvnw.cmd -DskipTests package
```

```powershell
cd frontend; npm run lint; npm run typecheck
```

```powershell
cd admin; npm run lint; npx tsc --noEmit
```

When a backend endpoint changes, regenerate the mobile client types with the backend running, and commit the result:

```powershell
cd frontend; npm run api:types
```

## Known gaps

Payments, reviews, support and the AI chatbot (Milestones 4–5) are not built yet, and some built parts use development shortcuts (no SMS provider, local-disk uploads, no push on phones yet). The full list is in [knowngaps.md](knowngaps.md).
