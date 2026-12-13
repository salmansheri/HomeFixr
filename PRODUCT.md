# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users
- **Customers**: households in one launch town who need a plumber, electrician or carpenter. They open the app when something breaks, want to see who is nearby and trustworthy, book, and track the job to completion.
- **Workers**: local plumbers, electricians and carpenters who register, get verified, switch availability on and off, and accept or reject incoming job requests on the go. Many are less tech-savvy and use low-end Android phones on patchy mobile networks.
- **Admins** (secondary, web admin panel): the HomeFixr team, who approve workers, manage categories and pricing, and handle bookings, payments and disputes.

## Product Purpose
HomeFixr is a home-services marketplace: customers book nearby verified workers for home repairs. It launches with one town, three services (plumber, electrician, carpenter) and Android first. Success means real bookings happening in the launch town without the team stepping in, and a stranger completing a booking without help.

## Positioning
- **Verified local workers**: every worker is ID-checked and approved by HomeFixr before customers can see them.
- **Fast nearby dispatch**: a request goes out to the closest available workers, and the first to accept gets the job.
- **Tamil-first and simple**: works in Tamil and English and stays easy for less tech-savvy workers and customers.
- **Fair, clear pricing**: base prices are shown up front, customers pay by cash or UPI, and workers get a fair commission.

## Operating Context
- The customer and worker roles share one mobile app (Expo / React Native). The admin panel is a separate Next.js web app.
- Workers use the app outdoors and between jobs: one-handed, in sunlight, on slow or dropping connections. Offline and poor-network handling matter.
- Booking moves through REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED / CANCELLED, with push notifications at each step.
- Login is by phone number with OTP. Customers save addresses with a map pin.

## Capabilities and Constraints
- The roadmap is in `homefixr-development-milestones.md` (Milestones 0–6). Anything outside it waits until after launch.
- Planned: worker registration with ID upload and admin approval, "workers near me" search, booking and dispatch, Razorpay plus cash payments, reviews, an AI support chatbot (Tamil and English) with human escalation, and SOS/report.
- Android first. iOS is in the post-launch backlog.
- Undecided: the launch town, the SMS/OTP provider (a dev stub for now), and production file storage.

## Brand Commitments
- Name: **HomeFixr**.
- Tagline: **"Home repairs, sorted."**
- A logo and colours exist but aren't in the repo yet. Ask the user for them before any brand or visual work, and don't invent replacements. The blue `primary` in `frontend/src/constants/theme.ts` is a placeholder.

## Evidence on Hand
- No real testimonials, worker counts, ratings, prices or press yet. Don't fabricate any of them.
- The launch categories are seeded in the backend: Plumber, Electrician, Carpenter.

## Product Principles
1. Trust is earned visibly: verification, ratings and clear status beat marketing claims.
2. Speed to a confirmed worker matters more than browsing.
3. Design for the least tech-savvy worker on the cheapest phone, then everyone benefits.
4. No surprises on price: show base prices before booking and explain any change.
5. Tamil and English are both first-class, never an afterthought.

## Accessibility & Inclusion
- Full Tamil and English localisation, with replies in the user's language.
- Large touch targets, readable text and high contrast for outdoor use on small, low-end Android screens.
- Clear, plain-language copy for less tech-savvy users.
