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

  ink: '#000000',
  inkMuted: '#5E5E5B',
  inkFaint: '#8E8E8A',
  inkInverse: '#FFFFFF',
  /** the dark hero surface */
  night: '#0D0D0D',
  nightRaised: '#1C1C1B',

  primary: '#000000',
  primaryPressed: '#2A2A2A',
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
  { key: 'slate', fg: '#2B2B2A', bg: '#ECECEA', solid: '#161616', onSolid: '#FFFFFF' },
] as const;

export type PaletteKey = (typeof palette)[number]['key'];

export function paletteFor(key?: string | null) {
  return palette.find((p) => p.key === key) ?? palette[0];
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const fonts = {
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  head: 'BricolageGrotesque_700Bold',
  headHeavy: 'BricolageGrotesque_800ExtraBold',
} as const;

export const type = {
  /** one big number, e.g. the balance on Home */
  hero: { fontFamily: fonts.headHeavy, fontSize: 52, lineHeight: 56, letterSpacing: -1.6 },
  numeral: { fontFamily: fonts.headHeavy, fontSize: 34, lineHeight: 38, letterSpacing: -0.9 },
  display: { fontFamily: fonts.headHeavy, fontSize: 34, lineHeight: 38, letterSpacing: -1 },
  title: { fontFamily: fonts.head, fontSize: 24, lineHeight: 28, letterSpacing: -0.6 },
  section: { fontFamily: fonts.head, fontSize: 20, lineHeight: 24, letterSpacing: -0.4 },
  heading: { fontFamily: fonts.bodySemi, fontSize: 17, lineHeight: 23, letterSpacing: -0.1 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bodySemi, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16 },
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
