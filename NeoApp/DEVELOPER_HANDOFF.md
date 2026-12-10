# Developer Handoff — ElectroRead PH

## Objective

Create and validate an Android/iOS meter-reader application with the supplied HTML prototype as the visual/functional reference. This repository is a native starter conversion, **not a deployed, tested, or production-complete application**. Preserve all described prototype user journeys as real backend integrations are added.

## Current prototype mapping

| Source HTML function/UI | Native implementation | Remaining production requirement |
| --- | --- | --- |
| `view-login`, `handleLogin()` | `LoginScreen`, `App.signIn()` | Real credential exchange, session handling, role/route scopes |
| `view-list`, `renderSubscribers()` | `SubscriberListScreen` | Paginated/fetched authorized route data, load errors, sync |
| `view-detail`, `displayCalculation()` | `SubscriberDetailScreen`, `utils/format.ts` | Server validated readings and tariff computation |
| `renderDailyReadings()` | `SubscriberDetailScreen` | Daily logs API, edit policy, reliable time zone/timestamps |
| `view-scanner`, `getUserMedia()` | `ScannerScreen`, `expo-camera` | OCR provider, image handling, camera state, model validation |
| `triggerSimulatedScan()` | `services/ocr.ts` mock | Replace mock with real OCR, confidence, review, retry |
| `applyManualReading()` | `ScannerScreen.applyManual()` | Authorized manual override/audit reason, anomaly handling |
| `submitCurrentReading()` | `App.submitReading()` local | POST submission, concurrency, retries, idempotency |
| `showModal()`, `closeModal()` | `NoticeModal` | Accessibility and confirmation UX review |

## Feature acceptance criteria

- Login: invalid credentials do not enter subscriber list. Valid demo credentials do. Real auth must use HTTPS and server checks.
- Directory: filter All/Pending/Done and search by either meter ID or subscriber name; tapping a card opens its record.
- Details: previous reading/date and previous charge shown; captured reading yields nonnegative consumption and estimated amount.
- Daily logs: Add Record saves a daily entry independent of monthly completion status and lists newest first.
- Monthly: a valid reading creates an unsubmitted draft; "Finalize & Submit Bill" changes status to Completed.
- Completed subscriber: shows saved current reading; monthly scan and submit action no longer shown; daily add remains accessible.
- Camera: back camera permission requested. If permission is denied or a device has no camera, user can still submit a manual reading.
- Manual override: rejects blank, nonsensical, negative, fractional, and below-previous readings. Real system should define meter rollover/reset rules.
- Navigation: back from scanner to details; back from details to directory; Android hardware Back matches screen flow.
- State: demo entries survive restart on the same device. Production state requires synchronization and conflict handling.
- Modal language: no claim that a simulated OCR or local save is a verified backend transaction.

## Production backlog (suggested order)

### 1 — Authentication / identity

- Replace the hardcoded Reader ID/PIN. Use an approved identity provider/backend with short-lived access tokens and refresh policy.
- Enforce route and meter permissions on the **server**, not just in the UI.
- Put sessions/tokens only in secure storage. Implement logout invalidation and automatic session expiry.

### 2 — Subscriber data and offline policy

- Define entities: `subscriber`, `meter`, `route`, `reading`, `daily_reading`, `billing_cycle`, `submission`, `audit_event`.
- Add GET routes/assigned subscribers with cursor pagination or delta sync.
- Define offline operation rules. Never use AsyncStorage to retain sensitive live PII without security review; use protected encrypted storage/db as appropriate.
- Add sync queue, last successful sync timestamp, sync errors, and duplicate conflict resolution.

### 3 — OCR and evidence capture

- Implement `recognizeMeterReading()` as an OCR service interface that accepts a securely managed photo (or upload reference) and returns: parsed kWh reading, confidence, source, image reference, model/version, failure reason.
- Keep cloud API keys/secrets on a backend, not in the React Native bundle.
- Add manual correction and confirmation of OCR results with confidence and anomaly warnings. Keep appropriate audit metadata.
- Decide on photo privacy/retention, consent, upload encryption, and deletion policies.

### 4 — Meter/billing business logic

- Replace constant `ELECTRIC_RATE_PER_KWH=10.25` with a tariff policy validated by the utility or billing backend.
- Define treatment of negative consumption, rollover, damaged meters, zero readings, missing prior reads, tariff changes, VAT/subsidies/adjustments, and rounding.
- Calculate authoritative bill totals on the backend. The app may show a *preview* only.

### 5 — Submission & accountability

- Add API endpoint for reading submission with a generated idempotency key, timestamp, geofence/GPS only if required, device/reader ID, evidence photo reference, and optional comments.
- Support acknowledgment and explicit submission states: local draft, queued, syncing, confirmed, rejected. Never label queued work as server-completed.
- Add integration tests for repeated taps, duplicate records, partial network failure, stale route versions.

### 6 — Quality and release

- Establish error monitoring (without logging secrets or subscriber data), performance metrics, QA device matrix, crash tests, accessibility checks, and instrumentation tests.
- Configure proper app icons, bundle IDs, signing, privacy policies, and EAS release builds.
- Test Android and iOS real devices (camera permission denied/granted, airplane mode, poor signal, screen reader, small device).

## Backend contract sketch — to agree with backend team

These are illustrative only; the source HTML does NOT define APIs.

```text
POST /auth/login
GET  /routes/me/subscribers?cursor=...
GET  /meters/:meterId/readings
POST /meter-readings/ocr         (photo upload or signed object reference)
POST /meter-readings             (idempotent submission)
POST /meter-readings/daily       (daily log)
GET  /sync/changes?since=...
```

## Delivery checklist

- [ ] Native app boots with `npm install`, `npm run typecheck`, `npm start` (ngrok tunnel mode)
- [ ] Both iOS and Android manual QA signed off
- [ ] Screen parity compared with `reference/index.html`
- [ ] Real authentication and backend API integrated
- [ ] Real OCR integrated, reviewed, and validated
- [ ] Production tariff rules confirmed by business owner
- [ ] Secure storage, permissions, privacy, retention approved
- [ ] Offline sync and retry strategy tested
- [ ] App Store / Play Store builds and signing tested

## Definition of “developer-ready”

The included project gives a developer native UI screens, typed data interfaces, demo logic, a camera integration boundary, and an integration checklist. It **does not** demonstrate a completed API/OCR/billing backend, production security, app-store readiness, or passed end-to-end device tests.
