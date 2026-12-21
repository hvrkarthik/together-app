/**
 * Design tokens for Together.
 *
 * Identity: confident black on white (the way the best transport and fintech
 * apps do it), one signature marigold, and saturated colour reserved for the
 * things that belong to people: their spaces. Everything else stays quiet so
 * those moments can carry the personality.
 */
export const colors = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  /** neutral fill used for tiles, inputs and grouped rows */
  surfaceAlt: '#F3F3F2',
  surfacePressed: '#E9E9E7',
  border: '#EAEAE8',
  borderStrong: '#CFCFCB',

  ink: '#1F2024',
  inkMuted: '#5F6368',
  inkFaint: '#80868B',
  inkInverse: '#FFFFFF',
  /** the light hero surface: a pale marigold wash */
  hero: '#FFF3CB',
  heroLine: '#F0CF6E',
  /** deep edge under tactile buttons */
  brandLip: '#D9A300',

  primary: '#15171C',
  primaryPressed: '#2A2D33',
  primarySoft: '#F3F3F2',

  /** signature colour */
  brand: '#FFC21A',
  brandPressed: '#F0B000',
  brandSoft: '#FFF4CF',

  /** readable warm text colour for "due soon" states */
  accent: '#B45F00',
  accentSoft: '#FFF1D6',

  success: '#0B8A4A',
  successSoft: '#E1F4EA',
  warning: '#9A6400',
  warningSoft: '#FFF1D6',
  danger: '#D3302B',
  dangerSoft: '#FDE7E6',

  scrim: 'rgba(0,0,0,0.5)',
} as const;

/**
 * Colour keys are stored on notes and spaces, so the keys never change.
 * fg: for icons and small marks on white. bg: soft tint. solid: full-bleed
 * card colour. onSolid: text that sits on the solid.
 */
export const palette = [
  { key: 'blue', fg: '#2D4BFF', bg: '#E8ECFF', solid: '#2D4BFF', onSolid: '#FFFFFF' },
  { key: 'green', fg: '#0B8A4A', bg: '#E1F4EA', solid: '#14B866', onSolid: '#04210F' },
  { key: 'amber', fg: '#B45F00', bg: '#FFF1D6', solid: '#FFC21A', onSolid: '#000000' },
  { key: 'rose', fg: '#D6285F', bg: '#FFE6EE', solid: '#FF4F7D', onSolid: '#FFFFFF' },
  { key: 'teal', fg: '#0A8582', bg: '#DDF3F2', solid: '#12C2BC', onSolid: '#02302F' },
  { key: 'slate', fg: '#4B5666', bg: '#ECEEF2', solid: '#6B7A90', onSolid: '#FFFFFF' },
] as const;

export type PaletteKey = (typeof palette)[number]['key'];

export function paletteFor(key?: string | null) {
  return palette.find((p) => p.key === key) ?? palette[0];
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const fonts = {
  light: 'DMSans_300Light',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemi: 'DMSans_500Medium',
  bodyBold: 'DMSans_600SemiBold',
  head: 'DMSans_500Medium',
  headHeavy: 'DMSans_600SemiBold',
} as const;

/**
 * One light, friendly geometric family. Big numbers go Light (the way Google
 * Pay and Apple Pay show amounts); everything else is Regular or Medium, never
 * bold, so the screen feels calm and lets colour and space do the work.
 */
export const type = {
  /** one big number, e.g. the balance on Home */
  hero: { fontFamily: fonts.light, fontSize: 56, lineHeight: 62, letterSpacing: -1.6 },
  numeral: { fontFamily: fonts.light, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  display: { fontFamily: fonts.bodyMedium, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  title: { fontFamily: fonts.bodyMedium, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  section: { fontFamily: fonts.bodyMedium, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, letterSpacing: -0.05 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
} as const;

export type TypeVariant = keyof typeof type;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  raised: {
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const;
