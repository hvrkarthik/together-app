/**
 * Design tokens for Together.
 * A calm, paper-like light theme: warm neutral canvas, a single confident
 * "ink blue" brand colour and a vermilion accent used sparingly.
 */
export const colors = {
  bg: '#F6F5F1',
  surface: '#FFFFFF',
  surfaceAlt: '#EFEDE7',
  border: '#E6E3DB',
  borderStrong: '#D5D1C6',

  ink: '#171A21',
  inkMuted: '#5B6070',
  inkFaint: '#8B8F9C',
  inkInverse: '#FFFFFF',

  primary: '#2457D6',
  primaryPressed: '#1C46B0',
  primarySoft: '#E7EDFB',

  accent: '#E4572E',
  accentSoft: '#FCEBE5',

  success: '#1F8A5B',
  successSoft: '#E4F4EC',
  warning: '#B7791F',
  warningSoft: '#FBF1DC',
  danger: '#C93A3A',
  dangerSoft: '#FBE7E7',

  scrim: 'rgba(23,26,33,0.42)',
} as const;

/** Muted category palette for spaces, notes and avatars. */
export const palette = [
  { key: 'blue', fg: '#2457D6', bg: '#E7EDFB' },
  { key: 'green', fg: '#1F8A5B', bg: '#E4F4EC' },
  { key: 'amber', fg: '#B7791F', bg: '#FBF1DC' },
  { key: 'rose', fg: '#C2417A', bg: '#FBE8F1' },
  { key: 'teal', fg: '#0F766E', bg: '#DDF2EF' },
  { key: 'slate', fg: '#475069', bg: '#E8EAF0' },
] as const;

export type PaletteKey = (typeof palette)[number]['key'];

export function paletteFor(key?: string | null) {
  return palette.find((p) => p.key === key) ?? palette[0];
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const fonts = {
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  head: 'PlusJakartaSans_700Bold',
  headHeavy: 'PlusJakartaSans_800ExtraBold',
} as const;

export const type = {
  display: { fontFamily: fonts.headHeavy, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  title: { fontFamily: fonts.head, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.bodySemi, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bodySemi, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 11.5, lineHeight: 15, letterSpacing: 0.5 },
} as const;

export type TypeVariant = keyof typeof type;

export const shadow = {
  card: {
    shadowColor: '#1B1F2A',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  raised: {
    shadowColor: '#1B1F2A',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;
