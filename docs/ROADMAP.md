# Scope and roadmap

Principle: **everything in the app must work with zero paid services.** That shaped what version 1.0 includes.

## Shipped in 1.0 (works offline, no server)

Notes & lists, reminders, version history, biometric lock, voice notes, attachments · Spaces with QR/file sharing and merge · Expenses with splits, settle-up, monthly reports · Scanner (QR, OCR, PDF) · Nearby sharing via share sheet and QR · NFC tag writing · IR TV remote (beta).

## Not in 1.0, and why

| Item | Why | Path forward |
| --- | --- | --- |
| Real-time collaborative editing (Yjs/CRDT over WebSockets), NestJS/Postgres/Redis, FCM push | Needs an always-on server; no host is free without limits, which the project rules out | Self-host later or use a free-tier backend if limits are acceptable; the data model already has `updated_at` + soft deletes for sync |
| Bluetooth / Wi-Fi Direct peer-to-peer | Requires custom native modules and device testing | V1.3 |
| GPS/location reminders, home-screen widgets | Background location and widget providers need native work and Play review | V1.3 |
| AC / set-top-box IR code libraries | Only TV codes are included and tested | Add tables in `src/lib/ir.ts` |
| Apple Vision OCR, iOS widgets, iOS release | iOS needs a Mac + Apple developer account | After Android launch |
| Voice-to-text, AI summaries | On-device speech-to-text is not free-and-reliable cross-device yet | V2.0 |

## Not yet verified on real hardware

IR transmit, NFC writing and OCR accuracy were built to platform docs but must be tried on physical phones before marketing them.
