# Design: Lock in with friends

A scoreboard for an inside joke: playful, a bit ruthless, quick to read.
Reference screens are in `design/mockups/`. Exact values are in `design/mockups/styles.css`.

## Color

| Name | Value | Use |
|---|---|---|
| Yellow | `#FFD23F` | The header area. Also the dare text on ink |
| Ink | `#171717` | Text, main button, dare band |
| White | `#FFFFFF` | The board and the bottom bar |
| Light gray | `#F4F4F1` | "Done today" button, page behind the column on desktop |
| Green | `#147A4B` | Only "done". Always with a word |
| Red | `#D92D20` | Only misses and "out". Always with a word or an X |
| Muted | `#5C5C57` | Quieter text on white, people who are out |
| Line | `#DEDED8` | Row dividers |
| Empty X | `#85857E` | Outline of a miss that has not happened |

- Red text goes on white only. On gray or yellow it is too weak.
- Green on yellow is only for the stamp, which carries its word in white.

## Type

Headings and big numbers use Bricolage Grotesque 800. Everything else uses Instrument Sans.
Both fall back to Noto Sans Thai and Noto Sans Myanmar.

| Text | Size | Notes |
|---|---|---|
| Day number | 160 to 208px | Width 88%. Always the biggest thing on the board |
| Goal, invite, huge | 128 to 200px | Width 75% |
| Goal, invite, big | 40 to 56px | For goals that do not fit huge |
| Goal, board | 40px | |
| Check-in count | 40px | Width 75%, tabular numbers |
| Dare | 32px | |
| Name | 19px, bold | Wraps, never cut off |
| Main button | 18px, bold | |
| Status and warnings | 15px | |
| Column labels | 13px | The smallest text |

Choosing the invite goal size:

- **Huge:** one or two words in Latin letters, 6 letters or fewer each. "No sugar" fits.
- **Big:** everything else.
- Goals in Thai or Burmese never use huge, and need 1.5 line height on every screen.

## Spacing and layout

- 8px steps, with 4px for tight pairs. 20px side margins.
- One column, 480px at most, centered. On desktop the page behind it is light gray.
- Colored bands run the full width of the column. No floating cards or shadows.
- The bottom bar sticks to the bottom, with safe-area padding.
- Corners: 14px on buttons and the stamp, 6px on small tags.

## Components

- **Header:** app name as one small line, then the goal, then the day.
- **Today's stamp:** answers "have I checked in?". Before: a dashed outline, "Not yet today".
  After: a solid green "Done" stamp in the same place, over the edge of the day number.
- **Member row:** name, status, check-in count, three Xs. Thin divider above. "You" is an ink tag.
  A warning or "Owes the dare" sits on its own line under the row.
- **Misses:** three X outlines that fill in red, left to right. Screen readers hear "2 misses".
- **Out:** name and count turn muted, the Xs stay red. "Owes the dare" is a tilted red tag.
- **Dare band:** ink, with the dare in yellow. Last on the board, right under the header on the invite.
- **Main button:** ink, 56px. After check-in it turns light gray with a green check and "Done today".
- **Second button:** white with a 2px ink outline, 48px.
- **Google button:** Google's light style scaled from 40px to 56px. Keep its colors, Google Sans
  and `google-g.png`, which is cropped from Google's own download. Do not redraw the logo.
- **Focus:** 3px ink outline, 3px away.

## Motion

- The stamp drops in over 300ms and the day number shakes as it lands. All done by 380ms.
- Play it only after the check-in is saved, not when the page is opened again later.
- With reduced motion, show the final state at once.
- Nothing else moves.

## Not allowed

Gradients, purple, glass, glows, shadows, stock photos, 3D art, and emoji as icons.
The Google logo is the only exception.
