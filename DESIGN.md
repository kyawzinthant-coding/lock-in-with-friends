# Design: Lock in with friends

A scoreboard for an inside joke: playful, a bit ruthless, quick to read.
Reference screens are in `design/mockups/`. Exact values are in `design/mockups/styles.css`.

## Color

| Name | Value | Use |
|---|---|---|
| Yellow | `#FFD23F` | The header area. Also the dare text on ink, and a field with an error |
| Ink | `#171717` | Text, main button, dare band |
| White | `#FFFFFF` | The board and the bottom bar |
| Light gray | `#F4F4F1` | "Done today" button, page behind the column on desktop |
| Green | `#147A4B` | Only "done". Always with a word |
| Red | `#D92D20` | Only misses and "out". Always with a word or an X. Not for form errors |
| Muted | `#5C5C57` | Quieter text on white, people who are out |
| Line | `#DEDED8` | Row dividers |
| Empty X | `#85857E` | Outline of a miss that has not happened |

- Red goes on white only. On gray or yellow it is too weak. The "Out" stamp is white for this reason.
- Green on yellow is only for the stamp, which carries its word in white.

## Type

Headings and big numbers use Bricolage Grotesque 800. Everything else uses Instrument Sans.
Both fall back to Noto Sans Thai and Noto Sans Myanmar.

| Text | Size | Notes |
|---|---|---|
| Day number | 160 to 208px | Width 75%, so the stamp leaves days 20 to 30 readable. Always the biggest thing on the board |
| Goal, invite, huge | 96 to 200px | Width 75%. Shrinks on short screens too |
| Goal, invite, big | 40 to 56px | For goals that do not fit huge |
| Goal, board | 40px | |
| Result, finished | 52 to 80px | Width 75%. "Aung, Su and May won" |
| Name on signed-out Home | 56 to 88px | Width 75%, two lines |
| Check-in count | 40px | Width 75%, tabular numbers |
| Dare | 32px | |
| Name | 19px, bold | Wraps, never cut off |
| Main button | 18px, bold | |
| Rule line in the header | 18px, weight 600 | |
| Fields | 18px | Never under 16px. Labels are 20px headings |
| Status, hints, errors | 15px | |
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
- Check phone screens at 320x568, 375x812 and 390x844, and at 390x664 and 375x550, roughly what a
  browser leaves once its bars are showing.
- On the invite, the goal, start line, rule, dare and Google button fit without scrolling at
  320x568, 375x550 and 390x664. "Joined" may be below the fold.

## Components

- **Header:** app name as one small line, then the goal, then the day.
- **Start line:** "Starts Jan 1, in 9 days", and "Starts tomorrow" on the last day. Whole days in
  Bangkok, no ticking clock. While waiting, the 9 becomes the big number.
  On the last day, the waiting screen shows "Starts tomorrow" in the result size, with no number or stamp.
- **Status stamp:** one place beside the big number that says where you stand.

  | Stamp | When | Look |
  |---|---|---|
  | Not yet today | Not checked in | Dashed ink outline |
  | Done | Checked in | Green, white text |
  | Out | You are out | White, red text |
  | You're in | Joined, not started | White, ink text |

  Signed-out visitors and people who are not members see no stamp.
- **Member row:** name, status, check-in count, three Xs. Thin divider above. "You" is an ink tag.
- **Warning:** "One more miss and you're out" shows only on your own row, when you have 2 misses and
  have not checked in today.
- **Misses:** three X outlines that fill in red, left to right. Screen readers hear "2 misses".
- **Out:** name and count turn muted, the Xs stay red. Whoever owes the dare gets a tilted red tag.
- **Dare band:** ink, with the dare in yellow. Last on the board, right under the header on the
  invite. It never stretches; spare space below it stays white.
- **Finished:** the goal, then the result. Name up to 3 winners, then use a count: "14 people won".
  Winners' rows say "Made it". The dare band says who owes the dare, or "no dare this time".
- **Fields:** heading as label, hint under it, 56px box with a gray outline. Never a placeholder as
  the label. The nickname on the join screen is one big box, so it does not feel like a form.
- **Field error:** the box fills yellow with an ink outline, and an ink "!" and a sentence say what to do.
- **Main button:** ink, 56px. "Saving…" in muted gray while it saves. After check-in it turns light
  gray with a green check and "Done today".
- **Second button:** white with a 2px ink outline, 48px.
- **Quiet link:** muted and underlined, 48px tall. For Leave, Privacy and Sign out.
- **Bar note:** a short line above the buttons, such as "That didn't save."
- **Google button:** Google's light style, scaled evenly from 40px to 56px, or 48px when it is second.
  14px corners. Keep its colors, Google Sans and `google-g.png`, which is cropped from Google's own
  download. Do not redraw the logo.
- **Pact list:** the goal, your status today, and the day number on the right. Not a card.
- **Share card:** 1080 x 1920. Yellow, white and ink bands. No text in the top 250px or bottom 300px,
  where story apps put their own buttons.
- **Focus:** 3px ink outline, 3px away.

## Motion

- The stamp drops in over 300ms and the day number shakes as it lands. All done by 380ms.
- Play it only after the check-in is saved, not when the page is opened again later.
- With reduced motion, show the final state at once.
- Nothing else moves.

## Not allowed

Gradients, purple, glass, glows, shadows, stock photos, 3D art, and emoji as icons.
The Google logo is the only exception.
