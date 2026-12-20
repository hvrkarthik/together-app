# Publishing Together on Google Play

Everything below uses free tools. The one fee is Google's one-time **Play Console registration (US$25)**, paid to Google; it can't be avoided for any Play Store app.

## 0. Decide the app id (do this first)

`app.together.life` is set in `app.json` (`android.package`, `ios.bundleIdentifier`). **It can never change after the first upload to Play.** If you want your own domain-style id (for example `com.yourname.together`), change it in `app.json` before step 4.

## 1. Create an upload keystore (once, keep it forever)

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore together-upload.jks \
  -alias together-upload -keyalg RSA -keysize 2048 -validity 10000
```

- Store `together-upload.jks` and its passwords in a password manager **outside the repository**. `*.jks` is git-ignored.
- Use Play App Signing (default for new apps): Google holds the real signing key; this is only your *upload* key, and Google can reset it if you lose it.

## 2. Build a signed bundle

Locally (needs JDK 17+, Android SDK 36/37, Node 22):

```bash
export TOGETHER_KEYSTORE_FILE=/absolute/path/together-upload.jks
export TOGETHER_KEYSTORE_PASSWORD='…'
export TOGETHER_KEY_ALIAS=together-upload
npm ci
npm run build:android
```

Output: `android/app/build/outputs/bundle/release/app-release.aab` (upload this) and `…/apk/release/app-release.apk` (install on a phone to test).

Or on GitHub: add repository secrets `ANDROID_KEYSTORE_BASE64` (`base64 -w0 together-upload.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, optionally `ANDROID_KEY_PASSWORD`, then run **Actions → Android release → Run workflow** (or push a tag such as `v1.0.0`) and download the artifact.

## 3. Test on real phones first

Install the APK and check: onboarding, create/edit notes and lists, reminder fires (Android 13+ asks notification permission), app lock, scanner (camera permission), share a space by QR between two phones, voice note, NFC and IR remote on devices that have them. IR/NFC/OCR have not been tried on hardware yet.

## 4. Play Console

1. Create the app (free, English, "App").
2. **App content**: privacy policy URL = `https://hvrkarthik.github.io/together-app/privacy.html` (requires Pages, see `docs/CMS.md`), ads = No, data safety = *no data collected or shared* (everything stays on the device; the CMS download sends no personal data), target audience 13+, no news/health/financial-service declarations. Expense tracking is bookkeeping only — it does not move money.
3. **Store listing**: copy from `docs/STORE_LISTING.md`; screenshots (phone, 1080×1920 or similar, at least 2) and a 512×512 icon (`assets/images/icon.png` is 1024 — downscale) and a 1024×500 feature graphic.
4. **Production → Create release** → upload the `.aab`.
5. New personal developer accounts must run a **closed test with at least 12 testers for 14 days** before production access. Plan for this.
6. Each later release: raise `android.versionCode` in `app.json` by 1 (and `version` if user-visible).

## 5. iOS later

Same codebase. Needs a Mac (or a cloud Mac runner), an Apple Developer account (US$99/yr, Apple's fee) and `npx expo prebuild --platform ios`. Android-only pieces (the IR module, `TRANSMIT_IR`) are already isolated; OCR needs an iOS implementation.
