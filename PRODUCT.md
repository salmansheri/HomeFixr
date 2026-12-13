# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

- **Customers:** households in a single launch town who need a plumber, electrician or carpenter and want a trustworthy person at the door quickly. The launch town and the typical customer profile are **not decided yet**.
- **Workers:** local plumbers, electricians and carpenters who receive and run jobs from the same app. Many are less tech-savvy, use low-end Android phones, and work on poor mobile networks.
- **Admins:** the HomeFixr team, who verify workers, manage the catalog and pricing, and handle bookings, payments and disputes from a separate web admin panel (Next.js).

## Product Purpose

HomeFixr is a home-services marketplace: a customer picks a service, and verified workers nearby are offered the job. The first to accept takes it, and both sides follow the booking from request to completion and payment. Success at beta: real bookings happen in the launch town without the team stepping in, and a stranger can complete a booking without help.

## Positioning

- **Hyper-local:** one town at launch, with workers from that town rather than a national brand's pool.
- **Verified and trusted:** every worker is ID-checked and approved by an admin before they can take jobs.
- **Fast nearby dispatch:** each request goes out to nearby available workers, and the first to accept wins.
- **Tamil-first and simple:** the app works in Tamil and English and stays simple enough for less tech-savvy workers and customers.

## Operating Context

- One Android app with two roles (customer and worker), chosen at onboarding. The customer and worker experiences are distinct flows inside it.
- Login is by phone number with a one-time code (OTP). Customers save addresses using a map pin (Google Maps).
- Workers toggle their availability and get incoming job requests with an accept/reject countdown, then move the job through ON_THE_WAY → IN_PROGRESS → COMPLETED. They depend on push notifications and must cope with weak connectivity.
- Payment is by UPI, card (Razorpay) or cash on completion, followed by a rating and review.
- There is in-app support with an AI chatbot (Tamil and English) that hands off to a human.

## Capabilities and Constraints

- Launch scope: three categories (Plumber, Electrician, Carpenter). Anything outside Milestones 0–6 in `homefixr-development-milestones.md` waits until after launch.
- Android first. iOS is in the post-launch backlog.
- Must work on small screens and low-end Android devices, with offline and poor-network handling (critical for workers).
- Booking states: REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED / CANCELLED.
- Worker verification states: PENDING / APPROVED / REJECTED.
- Stack: Expo (React Native, TypeScript, Expo Router) for the app, Spring Boot API, Next.js admin panel.
- **Undecided:** launch town, typical customer profile, brand identity (logo, colours, domain). The app's current `primary` colour is a placeholder.

## Brand Commitments

- Name: **HomeFixr**. Current tagline in the app: "Home repairs, sorted."
- Languages: Tamil and English, with the chatbot replying in the user's language.
- No logo, palette or domain yet (brand is a parallel track for weeks 1–2).

## Evidence on Hand

- Product plan: `homefixr-development-milestones.md`.
- No real users, workers, testimonials, ratings, prices or photos yet. Do not invent them. Seed categories exist in the database; service prices are managed later from the admin panel.

## Product Principles

1. **Trust before speed:** verification and clear status updates matter more than flashy features.
2. **Simple enough for any worker:** large, clear actions, minimal typing, and Tamil and English throughout.
3. **Works on a weak network and a cheap phone:** every flow must degrade gracefully.
4. **Local, not generic:** make it feel like the town's own service, not a national chain.
5. **Scope discipline:** ship the booking loop well before adding extras.

## Accessibility & Inclusion

- Tamil and English localisation across the app.
- Large touch targets and readable text for less tech-savvy users. Test on small screens and low-end Android.
