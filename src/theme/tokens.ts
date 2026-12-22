/**
 * Design tokens for Together.
 *
 * The app is built on a warm off-white canvas with white cards that lift off it
 * — the way wallets and banking apps separate content — plus near-black ink for
 * every action and one warm signature colour used sparingly. Amounts are set in
 * a monospaced face so columns of money line up and read as figures, not text.
 */
export const colors = {
  /** app canvas: a warm off-white so white cards read as surfaces */
  bg: '#F6F6F3',
  /** card and sheet surface */
  surface: '#FFFFFF',
  /** quiet fill for inputs, chips and icon holders */
  surfaceAlt: '#F1F1ED',
  surfacePressed: '#E8E8E3',
  border: '#E9E9E3',
  borderStrong: '#DCDCD5',

  ink: '#17181C',
  inkMuted: '#6B6F77',
  inkFaint: '#9A9DA4',
  inkInverse: '#FFFFFF',

  /** large tinted surfaces (onboarding, featured tiles) */
  hero: '#FFF4D6',
  heroLine: '#F2D68B',

  primary: '#17181C',
  primaryPressed: '#32343B',
  primarySoft: '#F1F1ED',

  /** signature colour, used in small doses */
  brand: '#FFB300',
  brandPressed: '#E8A100',
  brandSoft: '#FFF3D4',
  brandLip: '#C98A00',

  /** readable warm text colour for "due soon" states */
  accent: '#A96700',
  accentSoft: '#FFF1DA',

  success: '#15794F',
  successSoft: '#E4F2EB',
  warning: '#946200',
  warningSoft: '#FDF0D7',
  danger: '#C8322C',
  dangerSoft: '#FCE9E8',

  scrim: 'rgba(14,15,18,0.45)',
} as const;

/**
 * Colour keys are stored on notes and spaces, so the keys never change.
 * fg: icons and small marks on white. bg: soft tint behind them.
 * solid: full-bleed colour. onSolid: text that sits on the solid.
 */
export const palette = [
  { key: 'blue', fg: '#2F4FD8', bg: '#E9EDFD', solid: '#3C5BE0', onSolid: '#FFFFFF' },
  { key: 'green', fg: '#15794F', bg: '#E2F2EA', solid: '#1C8F5E', onSolid: '#FFFFFF' },
  { key: 'amber', fg: '#A96700', bg: '#FDF0D7', solid: '#E39A05', onSolid: '#FFFFFF' },
  { key: 'rose', fg: '#C02D5B', bg: '#FCE7EE', solid: '#D63C68', onSolid: '#FFFFFF' },
  { key: 'teal', fg: '#0A7470', bg: '#DFF1F0', solid: '#0E8C87', onSolid: '#FFFFFF' },
  { key: 'slate', fg: '#4B5666', bg: '#ECEEF2', solid: '#5B6878', onSolid: '#FFFFFF' },
] as const;

export type PaletteKey = (typeof palette)[number]['key'];

export function paletteFor(key?: string | null) {
  return palette.find((p) => p.key === key) ?? palette[0];
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;

export const fonts = {
  light: 'Geist_300Light',
  body: 'Geist_400Regular',
  bodyMedium: 'Geist_500Medium',
  bodySemi: 'Geist_500Medium',
  bodyBold: 'Geist_600SemiBold',
  head: 'Geist_600SemiBold',
  headHeavy: 'Geist_600SemiBold',
  monoLight: 'GeistMono_300Light',
  mono: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
} as const;

/**
 * One grotesque for language, one monospace for money. Nothing heavier than
 * SemiBold anywhere, so the page stays calm and the hierarchy comes from size,
 * colour and space rather than weight.
 */
export const type = {
  /** the one big figure on a screen */
  hero: { fontFamily: fonts.light, fontSize: 46, lineHeight: 54, letterSpacing: -1.6 },
  /** secondary figures: totals and balances inside a card */
  numeral: { fontFamily: fonts.light, fontSize: 30, lineHeight: 36, letterSpacing: -1 },
  /** an amount inside a list row */
  money: { fontFamily: fonts.monoMedium, fontSize: 14, lineHeight: 20, letterSpacing: -0.3 },
  display: { fontFamily: fonts.head, fontSize: 27, lineHeight: 33, letterSpacing: -0.7 },
  title: { fontFamily: fonts.head, fontSize: 21, lineHeight: 27, letterSpacing: -0.5 },
  section: { fontFamily: fonts.head, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.bodyMedium, fontSize: 15.5, lineHeight: 21, letterSpacing: -0.2 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  bodyStrong: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 11.5, lineHeight: 15, letterSpacing: 0.1 },
} as const;

export type TypeVariant = keyof typeof type;

export const shadow = {
  /** the lift under every white card */
  card: {
    shadowColor: '#1B1A14',
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  /** sheets, the floating button and anything that sits above a card */
  raised: {
    shadowColor: '#15140F',
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
} as const;
