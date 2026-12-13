# HomeFixr: Development Milestones

Stack: React Native (Expo) + TypeScript for mobile, Spring Boot + PostgreSQL/PostGIS + Redis for backend, Next.js for the admin panel.

**Assumptions:** solo or very small team, Android first, one launch town, 3 services (plumber, electrician, carpenter). Estimates are for roughly 15 to 20 focused hours a week and will shift with your availability. Adjust as needed.

**Rule of thumb:** each milestone ends with something that runs end to end. Backend and frontend work in parallel, with the backend API slightly ahead of the app.

---

## Milestone 0: Foundation (Week 1)

**Backend**
- [ ] Spring Boot project (modular monolith: `auth`, `users`, `workers`, `catalog`, `bookings`, `payments`, `notifications`)
- [ ] PostgreSQL + PostGIS + Redis via Docker Compose
- [ ] Flyway migrations, base schema (users, roles, categories, services)
- [ ] Global error handling, validation, OpenAPI/Swagger docs
- [ ] GitHub repo, GitHub Actions CI (build + test)

**Frontend**
- [ ] Expo project (TypeScript, Expo Router), folder structure
- [ ] Theme, design tokens, reusable components (Button, Input, Card)
- [ ] API client (typed from OpenAPI), env configs, error and loading patterns
- [ ] Next.js admin project skeleton

**Done when:** the app calls a health endpoint on a deployed dev server.

---

## Milestone 1: Auth and Profiles (Weeks 2 to 3)

**Backend**
- [ ] Phone OTP login, JWT access + refresh tokens
- [ ] Roles: CUSTOMER, WORKER, ADMIN
- [ ] Customer profile and saved addresses
- [ ] Worker profile: skills, experience, service area, photos
- [ ] File upload (S3/Cloudinary) for photos and ID documents
- [ ] Worker verification status (PENDING / APPROVED / REJECTED)

**Frontend (mobile)**
- [ ] Onboarding and splash, role selection
- [ ] OTP login flow, secure token storage
- [ ] Customer: profile, add/edit address (map pin picker)
- [ ] Worker: registration form with ID upload and skill selection

**Admin**
- [ ] Admin login, worker approval queue

**Done when:** a worker registers, an admin approves them, and a customer can sign in and save an address.

---

## Milestone 2: Catalog and Search (Week 4)

**Backend**
- [ ] Categories and services with base pricing
- [ ] "Workers near me" query using PostGIS, filtered by service and availability
- [ ] Ratings aggregate on worker profile
- [ ] Worker availability toggle

**Frontend**
- [ ] Customer home: category grid, search
- [ ] Service detail page, worker list with distance, rating and price
- [ ] Worker profile page (photos, reviews, skills)
- [ ] Worker app: availability on/off

**Admin**
- [ ] Manage categories, services and pricing (CRUD)

**Done when:** a customer opens the app and sees real nearby approved workers for a chosen service.

---

## Milestone 3: Booking Core (Weeks 5 to 7), the heart of the product

**Backend**
- [ ] Booking model and state machine: REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED / CANCELLED
- [ ] **Dispatch logic** (decide first): broadcast to nearby workers, first accept wins (recommended for the MVP)
- [ ] **RabbitMQ** message broker (added to Docker Compose) for dispatch and booking events:
  - Dispatch queue: a new booking request is published and fanned out to nearby available workers
  - Accept timeouts with a TTL + dead-letter queue: an unaccepted request is offered again in further rounds (reaching workers who have come online since) and is cancelled when the rounds run out
  - Booking state-change events (topic exchange) consumed by notifications (push) and real-time updates
  - Retries with a dead-letter queue for failed consumers; idempotent consumers so a redelivered message is harmless
- [ ] Redis keeps the short-lived state: the first-accept-wins lock (worker availability stays in the database, set by the worker's toggle)
- [ ] Concurrency safety so two workers can't accept the same job
- [ ] Time slots and scheduled bookings
- [ ] Cancellation rules
- [ ] Push notifications (FCM) for each state change
- [ ] Real-time updates (WebSocket or SSE) for booking status

**Frontend**
- [ ] Customer: booking flow (service → address → slot → confirm), live status screen, cancel
- [ ] Worker: incoming job request screen with accept/reject and countdown, active job screen with status buttons, job history
- [ ] Push notification handling and deep links
- [ ] Offline and poor-network handling (important for workers)

**Admin**
- [ ] Bookings list and detail, manual reassign or cancel

**Done when:** a customer books, a nearby worker gets a push, accepts, and both sides see status updates through to completion.

---

## Milestone 4: Payments and Reviews (Weeks 8 to 9)

**Backend**
- [ ] Razorpay integration (orders, webhooks, signature verification)
- [ ] Cash on completion option
- [ ] Platform commission calculation, worker earnings ledger
- [ ] Refunds on cancellation
- [ ] Reviews and ratings (only for completed bookings, one per booking)
- [ ] Invoice/receipt generation

**Frontend**
- [ ] Customer: pay screen (UPI/cards/cash), payment status, receipt, rate and review after the job
- [ ] Worker: earnings screen, payout history

**Admin**
- [ ] Payments overview, commission settings, payout tracking

**Done when:** a full paid booking works end to end, including a refund path.

---

## Milestone 5: Trust, Support and AI Chatbot (Weeks 10 to 12)

**Backend**
- [ ] **AI support chatbot service** behind a single model interface (hosted API such as Claude first, swappable for self-hosted Ollama later)
- [ ] Chatbot knowledge base: FAQs, cancellation/refund policy, how booking works, pricing rules
- [ ] Chatbot tools (read-only): look up the user's own bookings and status, payment and refund status. No write actions in the MVP
- [ ] Guardrails: only answer from the knowledge base and the user's own data, never invent policies or prices, refuse off-topic requests
- [ ] Escalation to a human: creates a support ticket with the conversation transcript when the bot can't resolve it, the user asks for a person, or the topic is a safety/payment dispute
- [ ] Conversation storage, per-user rate limits, token/cost caps, response caching for common questions
- [ ] Feedback signal (helpful / not helpful) and logging of unanswered questions to improve the knowledge base
- [ ] Complaints/dispute tickets
- [ ] Masked calling or in-app chat (choose one for the MVP)
- [ ] Rate limiting, audit logs, input hardening
- [ ] Data privacy basics (account deletion, consent)
- [ ] Monitoring: logs, error tracking (Sentry), uptime alerts

**Frontend**
- [ ] Report/SOS button, support screen
- [ ] **Chatbot screen** (customer and worker apps): chat UI, quick-reply suggestions ("Where is my booking?", "Cancel a booking", "Refund status"), typing indicator, "Talk to a human" button
- [ ] Chatbot in Tamil and English, with the reply in the user's language
- [ ] Graceful fallback when the AI is down: show FAQs and the support contact
- [ ] Chat or call button
- [ ] Empty states, error states, skeleton loaders
- [ ] Tamil and English localisation
- [ ] Accessibility and small-screen/low-end Android testing

**Admin**
- [ ] Dispute handling, dashboard (bookings, revenue, active workers)
- [ ] Support inbox for chatbot escalations (transcript view, assign, resolve)
- [ ] Knowledge base editor and a list of questions the bot couldn't answer
- [ ] Chatbot metrics: conversations, resolution rate, escalation rate, cost

**Done when:** you can hand the app to a stranger and they complete a booking without help, and the chatbot answers common questions correctly and hands off to a human when it can't.

---

## Milestone 6: Beta Launch (Weeks 13 to 14)

- [ ] Production infrastructure (VPS or AWS, managed Postgres, backups, HTTPS, secrets management)
- [ ] CI/CD for backend and EAS builds for the app
- [ ] Load test the booking and dispatch path
- [ ] Test the chatbot with real questions (including Tamil), prompt-injection attempts and cost spikes
- [ ] Play Store listing (privacy policy, terms, data safety form)
- [ ] Onboard 15 to 30 workers manually and invite a closed customer group
- [ ] Analytics (booking funnel, accept rate, time to accept) and crash reporting
- [ ] Feedback loop: fix the top issues weekly

**Done when:** real bookings happen in your launch town without you intervening.

---

## After Launch (backlog)

- Chatbot upgrades: voice input, write actions (reschedule or cancel from chat), proactive messages
- Other AI features: describe-the-problem booking, photo diagnosis, smart pricing, smart worker matching
- Live worker location tracking
- Coupons and referrals
- Subscriptions/maintenance plans
- Service warranty
- Emergency same-hour booking
- Photo/video upload with the problem description
- iOS release
- AI job matching and price estimation
- More cities and services

---

## Parallel Tracks (do alongside the milestones)

| Track | When |
|---|---|
| Brand (Homefixr logo, colours, domain, social handles) | Weeks 1 to 2 |
| Legal (terms, privacy policy, worker agreement) | Before Milestone 6 |
| Worker and customer acquisition | Start in Milestone 3 |
| Testing (backend integration tests, key app flows) | Every milestone |

## Risks to Watch

1. **Dispatch and concurrency bugs** in Milestone 3. Test with simulated parallel accepts.
2. **Worker app usability.** Workers may be less tech-savvy, so keep it simple and localised.
3. **Cold start.** Without workers, customers see an empty app. Onboard workers before opening to customers.
4. **Chatbot giving wrong answers** about refunds or prices. Keep it read-only, ground it in the knowledge base, and escalate to a human on payments and safety.
5. **Scope creep.** Anything not in Milestones 0 to 6 waits until after launch.
