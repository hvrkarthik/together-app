# Design system

**Idea:** a warm off-white canvas with white cards lifted off it, near-black ink
for every action, and one signature amber used sparingly. Content sits in cards;
colour belongs to the things that belong to people — their spaces and their
notes — so the rest of the screen can stay quiet. Nothing is dark except type
and buttons.

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#F6F6F3` | the canvas every screen sits on |
| `surface` | `#FFFFFF` | cards, sheets, the tab bar |
| `surfaceAlt` | `#F1F1ED` | inputs, chips, segmented controls, quiet buttons |
| `ink` | `#17181C` | text, primary buttons, the floating add button |
| `inkMuted` / `inkFaint` | `#6B6F77` / `#9A9DA4` | secondary text, captions, inactive icons |
| `brand` | `#FFB300` | the accent: switches, the voice button, small marks |
| `hero` | `#FFF4D6` | the few large tinted surfaces (onboarding, scanner tile) |
| space colours | blue, green, amber, rose, teal, slate | icon tiles and avatars (`palette[]`: `fg` on `bg`, or `solid`) |

**Type:** Geist for language, Geist Mono for money. Light (300) for the one big
figure on a screen, Regular for body text, Medium for row titles and buttons,
SemiBold only for headings. Amounts inside rows are monospaced so columns of
figures line up. Sentence case throughout; no all-caps labels.

**Shape:** pill buttons and chips, 20 px cards, 26 px hero surfaces, 10–14 px on
small controls. Cards carry a hairline border and a soft shadow. Grouped lists
live inside one card with hairline dividers inset past the icon.

**Icons:** Lucide, drawn at roughly 1.6 stroke so they match the weight of the
text rather than shouting over it. In a list they sit in a 40 px circle tinted
with the row's colour.

**Motion:** every pressable squishes with a spring (`ui/Tap`), the Home balance
counts up once on load, sheets spring in. Reduced-motion users skip the count-up.

Tokens live in `src/theme/tokens.ts`; shared components in `src/ui/`.
