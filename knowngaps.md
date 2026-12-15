# Known gaps

What HomeFixr does not do yet, or does only in a development-grade way. Milestones 0–3 of [the plan](homefixr-development-milestones.md) are built; everything below is either a later milestone or a shortcut taken in the built ones.

Last reviewed: 2026-12-14.

## Shortcuts in what's built

These work today but must change before real users.

| Gap | Today | Needed before | Fix |
| --- | --- | --- | --- |
| SMS for OTP | No SMS provider. Outside `prod` the code is always `123456` and is logged. | Beta (M6) | Send codes through [textbee.dev](https://textbee.dev/) (the chosen provider): a new `OtpSender` in the `auth` module for the `prod` profile, next to the dev `LoggingOtpSender`. |
| File storage | Photos and ID documents go to local disk (`backend/data/uploads`). Lost if the server is replaced; doesn't work with more than one instance. | Beta (M6) | Move to S3 or Cloudinary, as the M1 plan says. |
| Push on phones | `lib/push.ts` skips registration in Expo Go (no remote push there since SDK 53). The EAS `projectId` is set, but there is no development build yet, so phones rely on the WebSocket plus polling. | Beta (M6) | Make an EAS development build and set `HOMEFIXR_PUSH_EXPO_ENABLED=true` on the backend. |
| Google Maps key | The map picker uses the Google provider without a key, which only works in Expo Go. | First store build | Add the Android Maps API key to `app.json`. |
| Brand colours | `primary` in `frontend/src/constants/theme.ts` is a placeholder. | Beta (M6) | Settle the brand track (logo, palette), then update the tokens. |
| Launch town | Not decided; the map picker's fallback centre (`DEFAULT_CENTER` in `components/location/`) is Coimbatore as a placeholder. | Beta (M6) | Decide the town and update the defaults. |
| Dev secrets | The JWT secret and admin phone have dev defaults. `prod` refuses to start with the dev JWT secret, but nothing else is production-configured. | Beta (M6) | Secrets management as part of production infrastructure. |
| Payouts | Payouts are recorded by an admin after paying the worker outside the app (UPI or bank transfer). Refunds made through Razorpay are not reconciled if the database write fails after Razorpay accepts. | Beta (M6) | RazorpayX payouts, or a reconciliation job against the Razorpay dashboard. |
| Tests | No automated tests, by choice. CI only builds, lints and typechecks. | Before load testing (M6) | Integration tests for the booking and dispatch path at minimum. |

## Not built yet

### Milestone 4: Payments and reviews

Built: payments, ledger, refunds, commission and reviews on the backend; the app screens (pay, receipt, review, worker cash confirm and earnings); and the admin pages (payments overview and refunds, commission setting, payouts). Still open:

- A real Razorpay test-mode run. It needs test keys (`HOMEFIXR_RAZORPAY_KEY_ID`, `_KEY_SECRET`, `_WEBHOOK_SECRET`) and a public URL (tunnel) for the webhook. So far only the local stand-in has been exercised.
- Checking the app screens on an Android phone; they were checked on web only.

### Milestone 5: Trust, support and AI chatbot

Written but **not yet compiled past the first part, typechecked, linted or run** (the C: drive was full): the chatbot on Ollama, support tickets with hand-off and SOS, customer–worker chat, consent and account deletion, the admin audit log, API rate limiting, and the admin dashboard, support inbox and knowledge-base editor; in the app, the assistant chat, Help, Report/SOS, booking chat and account deletion. To check: backend compile and start (Flyway V8, V9), `npm run api:types`, typecheck and lint in `frontend/` and `admin/`, pull `qwen2.5:1.5b` and ask the bot real questions.

Also written since: a push when a ticket is resolved, skeleton loaders (`LoadingState`), a draft terms and privacy screen (`/legal`), and Tamil/English (`lib/i18n.ts`, chosen in the profile, defaulting to the device language).

Still to do:

- Tamil for the rest of the app: `lib/i18n.ts` covers home, Help, the booking buttons, error states and the profile language picker; every other screen's text still needs moving into it. All Tamil texts (app and chatbot) need checking by a native speaker.
- The terms and privacy text in `/legal` is a draft for a lawyer to review.
- Monitoring: Sentry error tracking (needs a Sentry project and DSN, plus `@sentry/react-native` and the Spring Boot 4 Sentry starter) and uptime alerts (an external checker on `/actuator/health`, or Grafana alerting in the bundled LGTM stack).
- Accessibility and small-screen testing on a low-end Android phone.

### Milestone 6: Beta launch

- Production infrastructure: hosting, managed Postgres, backups, HTTPS, secrets.
- CI/CD deploys for the backend and EAS builds for the app.
- Load test of booking and dispatch.
- Play Store listing, privacy policy, terms, worker agreement.
- Analytics (booking funnel, accept rate, time to accept) and crash reporting.

## Out of scope for now

Listed in the plan's post-launch backlog: iOS, live worker location tracking, coupons and referrals, subscriptions, warranties, more cities and services, and AI features beyond the support chatbot.
