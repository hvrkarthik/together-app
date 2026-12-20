# Text content (CMS)

No user-facing text lives in components. Screens call `t('some.key')`, `t('key', { n: 3 })` for `{n}` placeholders, `useCmsList('key')` for arrays and `useCmsFlag('flags.name')` for feature flags.

## How it works

- Source of truth: `cms/content.<locale>.json` (`{ "version": N, "locale": "en", "strings": { … } }`).
- The English file is bundled in the app. On launch and when the app returns to the foreground it fetches `<CMS_URL>/content.<locale>.json` (6 s timeout), deep-merges it over the bundled copy and caches it in SQLite. Offline, or if the request fails, the cached/bundled copy is used.
- `<CMS_URL>` defaults to `https://hvrkarthik.github.io/together-app/cms` and can be overridden at build time with `EXPO_PUBLIC_CMS_URL`.
- Feature flags (`flags.remote`, `flags.nfc`) let you hide a tool remotely.

## Editing text

1. Edit `cms/content.en.json` (keep placeholders like `{n}` intact).
2. `npm run cms:validate` — checks JSON, value types and that other locales have every key.
3. `npm test` — also fails if a screen uses a key that is missing from the file.
4. Push to `main`. The *Publish CMS and site* workflow deploys it to GitHub Pages.

Bump `"version"` when you publish a change so the app knows it is newer.

## GitHub Pages note

GitHub Pages is free for **public** repositories (private repos need a paid plan). Options:

- make this repository public; or
- create a small public repo (e.g. `together-content`), copy `.github/workflows/pages.yml` there, and set `EXPO_PUBLIC_CMS_URL` to its Pages URL; or
- host `cms/` anywhere else that serves static files over HTTPS (Cloudflare Pages, Netlify free tier, …).

Until it is hosted the app simply shows the bundled text.

## Other languages (not wired up yet)

Version 1.0 ships English only. The file naming (`content.<locale>.json`), the per-locale cache and `hydrate(locale)` / `refresh(locale)` already support more, but the app does not yet pick a locale from the device. To add one: create `content.hi.json` with the same keys (`npm run cms:validate` enforces it), then pass the chosen locale to `hydrate`/`refresh` in `src/app/_layout.tsx` and bundle that file in `src/cms/index.ts`.
