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

- **Huge:** one or two short words in Latin letters, if each fits on one line of a 320px phone. That is about 5 letters, fewer with "m" or "w". "No sugar" fits. "Runner" and "Mommy" do not. `src/lib/goal-size.ts` has the measured widths.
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

## Who sees what

- **Invite headline:** "Aung wants you in", using the creator's nickname. If the creator has left,
  "Your friends want you in", at 23px on screens under 360px wide so it stays on one line.
- **Invite, also in an in-app browser:** a quiet Privacy link sits under "Joined".
- **A started pact, for anyone who is not a signed-in member:** the normal board, with no stamp, no
  "You" tag and no warning. Only the bottom bar differs.

  | Visitor | Bottom bar |
  |---|---|
  | Signed out | "In this pact? Sign in to check in." and Continue with Google |
  | Signed out, in-app browser | "Open in your browser to check in", the instructions, Copy link |
  | Signed in, not a member | "Too late to join, but you can watch." and Start a pact |

- **"This pact is full", signed out:** Start a pact, then "Already in? Sign in." and the second-size
  Google button. In an in-app browser, only "Already in? Open in your browser." and Copy link.
- **A finished pact, for anyone who is not a signed-in member:** the same page with only Start a pact.
  In an in-app browser, "Open in your browser to start" and Copy link.
- **Signed-out Home in an in-app browser:** "Open in your browser to start" and Copy link replace
  both buttons.
- **Nobody joined at all:** "Nobody joined before Jan 1, and a pact needs 2 people."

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
- **Row order:** people still in come first, by most check-ins, then by who joined first. People who
  are out go below, latest out first.
- **Warning:** "One more miss and you're out" shows only in the bottom bar, right above the main button,
  when you have 2 misses and have not checked in today.
- **Misses:** three X outlines that fill in red, left to right. Screen readers hear "2 misses".
- **Out:** name and count turn muted, the Xs stay red. Whoever owes the dare gets a tilted red tag.
- **Dare band:** ink, with the dare in yellow. Last on the board, right under the header on the
  invite. It never stretches; spare space below it stays white.
- **Finished:** the goal, then the result. With more than 3 winners, or names over 24 characters in
  total, use a count: "14 people won". The dare band says who owes the dare, or "no dare this time".

  | How it ended | Winner's row | Winner card | Under the result |
  |---|---|---|---|
  | After day 30 | Made it | Made it to day 30 | |
  | Early, one person left | Outlasted everyone | Outlasted everyone | It ended on day 22. |
  | Early, nobody left | Won. Out on day 22 | Outlasted everyone | It ended on day 22. |

  In the last case winners keep three red Xs, but the name is not muted and has no dare tag. "Out on
  day 22" never breaks across lines.
- **Fields:** heading as label, hint under it, 56px box with a gray outline. Never a placeholder as
  the label. The nickname on the join screen is one big box, so it does not feel like a form.
  Limits: goal 60 characters, dare 80, nickname 24.
- **Field error:** the box fills yellow with an ink outline, and an ink "!" and a sentence say what to do.
  Focus moves to the first bad field. If saving fails, show "That didn't save." above the button and
  keep what was typed.
- **Main button:** ink, 56px. "Saving…" in muted gray while it saves. After check-in it turns light
  gray with a green check and "Done today".
- **Second button:** white with a 2px ink outline, 48px.
- **Quiet link:** muted and underlined, 48px tall. For Leave, Privacy and Sign out.
- **Bar note:** a short line above the buttons, such as "That didn't save."
  After a failed or cancelled sign-in, return to the same page with "Sign-in didn't work. Try again."
- **Copy link:** says "Link copied" for 2 seconds. If copying fails, show the link as selectable text.
- **Google button:** Google's light style, scaled evenly from 40px to 56px, or 48px when it is second.
  14px corners. Keep its colors, Google Sans and `google-g.png`, which is cropped from Google's own
  download. Do not redraw the logo.
- **Pact list:** the goal, your status today, and the day number on the right. Not a card.
- **Share card:** 1080 x 1920. Yellow, white and ink bands. No text in the top 250px or bottom 300px,
  where story apps put their own buttons.
  - The dare line always names who owes it: "Ko Ko owes the dare:", "Ko Ko and Su owe the dare:", or
    "5 people owe the dare:" for three or more. Never "First one out:" under someone else's name.
    If everyone owes it, "Everyone owes the dare:", as on the finished page.
  - Goal: 220px if it passes the "huge" rule, otherwise 96px.
  - Names over 10 characters: 112px on the out card, 64px in winner rows.
  - Dares over 30 characters: 64px. "Outlasted everyone": 144px, to stay on one line.
  - If it is still too tall, the Xs shrink first. Winner rows can shrink from 168px too.
- **App icon:** one large ink X on a yellow square, no text. See `design/mockups/icon.svg`. The X stays
  inside a centered circle 80% of the width, because Android crops icons to a circle.
- **Focus:** 3px ink outline, 3px away.

## Share texts

| When | Text |
|---|---|
| Invite | No sugar, 30 days from Jan 1. You in? |
| Nudge | No sugar, day 12. Checked in yet? |
| Out | I'm out of No sugar. Day 6. |
| Result | No sugar is over. See who won. (or "Nobody won.") |

## Motion

- The stamp drops in over 300ms and the day number shakes as it lands. All done by 380ms.
- Play it only after the check-in is saved, not when the page is opened again later.
- With reduced motion, show the final state at once.
- Nothing else moves.

## Not allowed

Gradients, purple, glass, glows, shadows, stock photos, 3D art, and emoji as icons.
The Google logo is the only exception.
