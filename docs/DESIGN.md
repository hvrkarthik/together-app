# Design system

**Idea:** quiet, high-contrast black and white like the best transport and fintech apps, with one signature marigold and a single dark hero card. Saturated colour is reserved for things that belong to people (their spaces and notes); everything else stays neutral so those moments carry the personality.

| Token | Value | Use |
| --- | --- | --- |
| `ink` | `#000000` | text, primary buttons, active tab |
| `night` | `#0D0D0D` | the dark hero card (Home, empty Spaces, scanner tile) |
| `brand` | `#FFC21A` | the one accent: primary call to action on dark, "+" button, active tab dot |
| `surfaceAlt` | `#F3F3F2` | tiles, inputs, grouped rows, chips |
| space colours | blue, green, amber, rose, teal, slate | full-bleed space cards, note marks (`palette[].solid`) |

**Type:** DM Sans only, in light weights: Light (300) for big amounts, Regular for body text, Medium for titles and labels; no bold. Sentence case throughout; no all-caps labels. Icons are drawn with thin strokes and softened greys (ink #1F2024, muted #5F6368, faint #80868B).

**Shape:** 14 px controls, 20 px cards, 28 px hero surfaces. Lists are flat rows with hairline dividers, not boxed cards.

**Motion:** every pressable squishes with a spring (`ui/Tap`), primary buttons are tactile (a solid lip they press into), the Home balance counts up once, sheets spring in. Reduced-motion users skip the count-up.

Tokens live in `src/theme/tokens.ts`; shared components in `src/ui/`.
