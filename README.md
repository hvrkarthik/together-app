# Together

Your everyday personal and shared life companion — notes, checklists, reminders, shared spaces, split expenses, a scanner and a few handy tools, in one calm app.

Built with **Expo / React Native + TypeScript**. Offline-first, no account, no ads, no analytics, and every tool in the stack is free.

## What's in version 1.0

| Area | What works today |
| --- | --- |
| **Notes & lists** | Rich notes, checklists, pinning, colours, reminders (local notifications), version history with restore, shake to undo, attachments (photos, files, voice recordings), biometric app lock |
| **Spaces** | Home, Trip, Work, Family… with members, shared notes/lists and expenses. Share a space by QR code, file or clipboard; importing merges changes (last write wins) |
| **Expenses** | Equal / exact / percent splits, per-person balances, simplified settle-up, monthly spending report |
| **Scanner** | QR & barcode, text recognition (on-device ML Kit), document → PDF, receipt total detection |
| **Nearby** | Send a space or file with the system share sheet, share Wi-Fi via QR, receive by scanning |
| **NFC** | Write a `together://` tag that opens a note or space |
| **Remote** *(beta)* | Infrared TV remote (Samsung / LG / Sony) on phones that have an IR blaster |
| **Voice** | Record voice notes, listen back, read notes aloud |

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for what is intentionally *not* in 1.0 (real-time sync, Bluetooth/Wi-Fi Direct, widgets, iOS-specific native pieces…) and why.

## Free-only stack

Expo (open source), React Native, SQLite, ML Kit on-device OCR, GitHub (repo, Actions, Pages) for CI and the CMS. No paid or metered backend anywhere. The only unavoidable cost is Google's one-time Play Console registration fee, charged by Google, not by any tool here.

## Getting started

```bash
npm install
npm start          # Expo dev server (web preview works for most screens)
npm run typecheck
npm test
```

Native Android (device or emulator): `npm run android` (needs Android Studio / SDK 36+, JDK 17).

## Text is not hard-coded (CMS)

Every string in the UI comes from [`cms/content.en.json`](cms/content.en.json) via `t('key')`. That file is:

1. **bundled** into the app (works offline, first launch), and
2. **published** to GitHub Pages by `.github/workflows/pages.yml`; the app fetches it on launch and merges it over the bundled copy.

So you can fix a typo or reword a screen by editing one JSON file and pushing — no store release. Details: [`docs/CMS.md`](docs/CMS.md).

## Releasing to Google Play

Step by step in [`docs/PUBLISHING.md`](docs/PUBLISHING.md) (keystore, GitHub secrets, building the AAB, store listing text).

## Project layout

```
cms/            text content (the CMS source of truth)
modules/        local native module (infrared transmitter, Kotlin)
plugins/        Expo config plugin (release signing from env vars)
public/         static pages published with the CMS (privacy policy)
scripts/        icon generator, CMS validator, Android build
src/app/        screens (expo-router)
src/features/   composed UI pieces (sheets, cards, import flow)
src/lib/        pure logic: splits, reports, sharing bundles, IR codes, OCR, dates
src/db/         SQLite schema + migrations
src/store/      zustand stores
src/ui/         design system components
src/theme/      design tokens
__tests__/      unit tests
docs/           architecture, CMS, publishing, store listing, roadmap
```
