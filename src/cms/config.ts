/**
 * Where the live CMS document is served from.
 * The CMS is a git-backed headless CMS: the JSON in /cms of this repository is
 * published to GitHub Pages (free) by .github/workflows/pages.yml and fetched here.
 * Override per build with EXPO_PUBLIC_CMS_URL.
 */
export const CMS_BASE_URL: string =
  process.env.EXPO_PUBLIC_CMS_URL ?? 'https://hvrkarthik.github.io/together-app/cms';

export const CMS_TIMEOUT_MS = 6000;
export const DEFAULT_LOCALE = 'en';
