# ElectroRead PH — React Native Developer Handoff

**Status:** React Native + Expo + TypeScript **working starter conversion of the supplied HTML prototype**, **not a production-ready app**. Original HTML preserved unchanged at `reference/index.html`.

## Quick start

Requirements: Node.js 22.13+ (or 24.3+), npm, Android device/emulator or iOS device/simulator, and Expo Go or an Expo development build. Use a *real device* for camera testing.

```bash
cd ElectroReadPH_ReactNative_Developer_Handoff
npm install
npx expo install --fix   # align versions with installed Expo SDK if requested
npm run typecheck
npm start
```

The development server uses tunnel mode so a phone can reach it even when the
phone and computer are on different or restrictive networks. The ngrok tunnel
does not require an Expo account. Open the QR code with Expo Go. If Expo Go
still shows a cached update error, restart with
`npx expo start --tunnel ngrok --clear` and scan the new QR code. On an emulator
use Expo's prompts.

**Demo credentials only:**
- Reader ID: `READER-2026`
- Access PIN: `12345`

These were copied from the original prototype. **Remove them before production** and implement server authentication.

## Included screens / behavior

1. **Login** — retains demo credential validation, error UI and success modal.
2. **Subscriber List** — name/meter search, All/Pending/Done filters, status chips, completed readings, logout.
3. **Subscriber Detail** — previous readings, previous estimated charge, current reading, consumption and estimated bill.
4. **Daily Reading Logs** — chronological logs; Add Record enters scanner in `daily` mode.
5. **Scanner** — real native camera preview (if permitted), capture attempt, **mock OCR** result; manual override works without the camera.
6. **Finalize** — commits monthly reading locally and updates subscriber status to completed.
7. **App storage** — local demo persistence for subscriber state via AsyncStorage, which is **unencrypted**.

The original UI uses Tailwind + web gradients + FontAwesome. These have been replaced by React Native style rules, native gradient views and Expo Ionicons in a similar slate/cyan visual system. The physical OS status bar and safe areas replace the HTML phone outline/notch mockup. Layout is responsive; it is not pixel-identical.

## Important demo limitations

- **No OCR integration:** `src/services/ocr.ts` produces simulated values, just as the HTML does. Camera photos may be captured but are not processed by OCR. Replace this adapter with a production OCR solution and use a review/confirmation step.
- **No backend / API:** neither login nor submission sends network requests. Success notices distinguish local demo completion from a real server submission.
- **No real tariff engine:** `src/utils/format.ts` uses the original flat `₱10.25/kWh` rate for demo. It is not an authoritative utility rate; taxes, subsidies, adjustments and real billing logic are not calculated.
- **Not suitable for real customer records:** seed data and demo records reside in source and in unencrypted AsyncStorage. Use backend authorization, approved local encrypted storage/offline protection, retention limits, and explicit privacy requirements.
- **No automated device testing performed:** this package is source-level handoff and must be installed, built, type-checked and tested on actual Android and iOS devices by the mobile developer.
- **No store assets:** configure release app icon, splash image, signing, identifiers, release certificates, privacy disclosures and store distribution.

## Architecture

```
App.tsx                      app state, simple screen flow, demo local persistence
src/types.ts                 subscriber and screen domain models
src/data/seed.ts             sample subscribers migrated from original HTML
src/theme.ts                 palette
src/components/UI.tsx        buttons, panels, status pill, notice dialog
src/screens/LoginScreen.tsx
src/screens/SubscriberListScreen.tsx
src/screens/SubscriberDetailScreen.tsx
src/screens/ScannerScreen.tsx
src/services/ocr.ts          DEMO OCR boundary — replace with real service
src/utils/format.ts          kWh, PHP, date, demo calculation
reference/index.html         unchanged source prototype
DEVELOPER_HANDOFF.md         production integration tasks and acceptance criteria
```

The flow uses a lightweight typed screen state because the original HTML is a 4-screen prototype. For production, a navigation library such as Expo Router/React Navigation is recommended for deep links, authenticated routes and restoring navigation stacks.

## Next development work

Read `DEVELOPER_HANDOFF.md` before quoting scope. At minimum implement backend authentication, authenticated subscriber fetching, encrypted offline data (if required), real OCR, confirmation review, authoritative tariff calculation, server-side submission, duplicate protection, sync status, error/retry handling, logging, and tests.

## Expo documentation

- https://docs.expo.dev/
- https://docs.expo.dev/versions/v58.0.0/sdk/camera/
- https://docs.expo.dev/guides/typescript/
- https://docs.expo.dev/build/introduction/

## Change policy

The uploaded HTML is **not modified**. This is a separate native source project. Future updates should be **targeted code diffs** against the relevant React Native files; don't rebuild unrelated UI modules.
