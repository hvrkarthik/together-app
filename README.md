# Together

Notes, lists and shared money for the people you actually live with.

Together holds the small stuff: the shopping list, the reminder you set for
yourself, the money someone fronted for dinner. Anything shared goes into a
*space* — a trip, a flatshare, a family — and everyone in that space works from
the same notes and the same balances.

It all sits in a SQLite database on the phone. There is no account and no
server. Spaces travel between phones as a QR code or a small file, and the app
merges whatever it receives, so two people can stay in step without anything
being uploaded anywhere. That also means it works on a plane, and that running
it costs nothing.

Android first. The code is cross-platform, but iOS has not been built or tested
yet, so treat it as unfinished.

## What it does

**Notes and lists** — text notes and checklists with photos, file attachments
and voice memos. Reminders fire as local notifications. Every edit is kept, so
you can look at an earlier version and restore it. Shake the phone to undo the
last change. Anything private can be locked behind the fingerprint sensor.

**Spaces** — a shared place with its own members, notes and expenses. Start one
from a template (family, trip, flatshare, study group) or from scratch. Share it
by showing a QR code, sending a file, or copying a short blob of text; on the
other phone the import screen shows what will change before it merges. Merging
is last-write-wins per record, with deletions kept as tombstones.

**Expenses** — split equally, by exact amounts, or by percentage. Together works
out what everyone owes and reduces the settle-up to the smallest number of
payments. There is a monthly report with a category breakdown and a six-month
trend. Money is stored in minor units, so nothing drifts by a paisa.

**Scanner** — QR codes, barcodes and printed text, read on the device with ML
Kit. Point it at a receipt and it tries to pick out the total; scan a few pages
and it writes them to a PDF.

**Nearby sharing** — pass a space or a file to the phone next to you through the
system share sheet, or put your Wi-Fi network on screen as a QR code for guests.

**NFC** — write a tag that opens a particular note or space when tapped.

**TV remote** — infrared, for Android phones that still have a blaster, with
code sets for Samsung, LG and Sony. It is the one feature that depends entirely
on the hardware, so the screen says so plainly when the phone has no emitter.

**Voice** — record a memo onto a note, play it back, or have a note read aloud.

[`docs/ROADMAP.md`](docs/ROADMAP.md) lists what was deliberately left out of this
first version — real-time sync, Bluetooth and Wi-Fi Direct transfers, home
screen widgets, location reminders — and why.

## Running it

```bash
npm install
npm start
```

`npm start` opens the Expo dev server. The web preview is good enough for
layout work; anything that touches the camera, NFC or infrared needs a real
Android phone:

```bash
npm run android      # needs Android SDK 36+ and JDK 17
```

Checks:

```bash
npm run typecheck
npm test
npm run cms:validate
```

## Building a release

`npm run build:android` runs `expo prebuild` and then Gradle, and leaves a
signed AAB and APK under `android/app/build/outputs/`. It reads the keystore
from `TOGETHER_KEYSTORE_FILE`, `TOGETHER_KEYSTORE_PASSWORD`, `TOGETHER_KEY_ALIAS`
and `TOGETHER_KEY_PASSWORD`; without them it falls back to the debug key, which
Play will not accept. The same build runs in GitHub Actions from four
repository secrets.

Keystore, store listing and the rest of the Play paperwork:
[`docs/PUBLISHING.md`](docs/PUBLISHING.md).

## Where the text lives

No screen has its text written into it. Every string comes from
[`cms/content.en.json`](cms/content.en.json) through `t('some.key')`. That file
is bundled into the app so the first launch works offline, and it is also
published to GitHub Pages, where the app looks for a newer version on start and
merges it over the bundled copy. Fixing a typo or rewording a screen is a JSON
edit and a push, not a store release. A unit test fails if any key used in the
code is missing from the file. More in [`docs/CMS.md`](docs/CMS.md).

## Layout

```
cms/            the text content
modules/        local native module (infrared transmitter, Kotlin)
plugins/        Expo config plugin (release signing from env vars)
public/         pages published alongside the content (privacy policy)
scripts/        icon generator, content validator, Android build
src/app/        screens (expo-router)
src/features/   composed pieces: sheets, cards, the import flow
src/lib/        plain logic: splits, reports, share bundles, IR codes, OCR, dates
src/db/         SQLite schema and migrations
src/store/      zustand stores
src/ui/         the design system
src/theme/      design tokens
__tests__/      unit tests
docs/           design, CMS, publishing, store listing, roadmap
```

## Cost

Nothing here is on a trial or a paid tier: Expo and React Native, SQLite, ML Kit
running on the device, Lucide icons, Geist from Google Fonts, and GitHub for the
repository, CI and the content host. The builds are local, not EAS. The only
money involved anywhere is Google's one-off registration fee for a Play Console
account, which is Google's charge and not a dependency of this project.

## Licence

MIT, see [LICENSE](LICENSE).
