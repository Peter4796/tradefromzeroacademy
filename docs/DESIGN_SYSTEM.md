# Design system

Tokens are defined in `src/app/globals.css` under `@theme`. Components consume them through Tailwind utilities. Change values there, not in components.

## Colour
| Token | Hex | Use |
|---|---|---|
| `navy-950` | #0B1628 | Primary text, dark surfaces, primary buttons |
| `navy-800` / `navy-700` | #1A2D4A / #26405F | Hover states, borders on dark |
| `gold-500` | #C6A15B | Accent on dark surfaces, decorative marks |
| `gold-700` | #7A5C26 | Accent text on light surfaces (eyebrows, links, labels). Darkened from #8A6A2F in P1 review to reach 4.5:1 on gold tints |
| `ivory-100` | #F5F3EE | Page background |
| `ivory-50` | #FBFAF7 | Raised surfaces (cards, hero bands) |
| `ivory-300` | #D6D0C1 | Hairline borders |
| `slate-700` / `slate-500` | #334155 / #5B6779 | Body text and secondary text |
| `positive` / `negative` | #166534 / #9F1D1D | Gains and losses only |
| `caution` | #8A5A00 | Status and review labels |

Gold is never used for body text on ivory: `gold-500` on ivory fails WCAG AA contrast. Use `gold-700` for small text.

Positive and negative colours are always paired with a sign or a word, so meaning does not depend on colour alone.

## Typography
- Interface: Inter (`--font-sans`).
- Editorial headings and long-form text: Newsreader (`--font-serif`).
- Financial figures: `.num` utility (tabular, lining numerals).

## Components
- `ButtonLink` and `buttonVariants`: primary, gold, outline, onDark, ghost. Sizes sm, md, lg.
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`.
- `Badge` with tones: neutral, gold, dark, positive, negative, caution, demo.
- `Container`, `Section` (tones: default, dark, paper), `Eyebrow`, `SectionHeading`.
- `StatusPage`: the honest placeholder for planned routes.

## Data presentation (P1 review)
- KPI tiles use a serif figure at `text-xl` below 640 px, `1.5rem` from 640 px, and `1.75rem` from 1280 px. Tiles inside narrower columns use two columns, so figures never clip.
- Financial tables are wrapped in a focusable, named scroll region on narrow screens.
- Calendars are native tables. Each day carries a screen-reader prefix for its date and P&L sign.

## Principles
No stock imagery, no decorative gradients, no manipulative countdowns, no fake live activity. Cards are used sparingly. Focus rings are gold-700 with a two-pixel offset.
