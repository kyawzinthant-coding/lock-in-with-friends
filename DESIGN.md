# Design: Lock in with friends

A crew of cartoon friends with 3 lives each. Playful, a bit cheeky, quick to read.
Reference screens are in `design/mockups/`. Exact values are in `design/mockups/styles.css`.
People read "challenge", never "pact". Code and links keep "pact".

`share-out.html` and `share-winner.html` still show the old look, with `styles-old.css`. They are redrawn in January.

## Color

The page color says where you stand. It fills the whole page, also on desktop.

| Name | Value | Use |
|---|---|---|
| Sky | `#AEE0FF` | Not yet today, not started, forms, and anyone who only watches |
| Sun | `#FFD21F` | Done today, a finished challenge, signed-out Home. Also the dare's text and a field with an error |
| Fog | `#D9DDE0` | You are out, nobody won, didn't start, didn't load. Also the "Game over" band |
| Ink | `#1A1A1A` | All text, main button, dare band |
| White | `#FFFFFF` | The shelf with names, bubbles, fields, "Done today" button |
| Soft | `#55595C` | Only the button while it saves, with white text |
| Heart red | `#FF3B45` | Only hearts. Never text |

- Text is ink on sky, sun, fog or white, or white or sun on ink. All pairs are 7:1 or better.
- Body colors of the characters are in `design/mockups/crew.js`. They are never used for text or status.

## Type

Bagel Fat One (one weight, 400) for headings, goals, big status words and main buttons.
Figtree 500 to 800 for everything else.
Both fall back to Noto Sans Thai and Noto Sans Myanmar: 900 for headings, 800 for names.
Thai and Burmese text always has 1.5 line height.

| Text | Size | On screens up to 700px tall |
|---|---|---|
| Name on signed-out Home | 27.4% of the width, up to 131px | 25%, up to 100px |
| Goal, huge | 21% of the width, up to 101px | 40px |
| Goal, huge, on the invite sign | 16.4% of the width, up to 79px | 36px |
| Goal, normal, and page titles | 40px | 32px |
| Goal, small | 28px | 22px, 20px on the sign |
| Result, finished | 13.4% of the width, up to 64px | 12%, up to 48px |
| "Alex wants you in" | 15.4% of the width, up to 74px. 32px for names over 8 characters | 10.3%, up to 42px |
| Your status | 28px | 24px |
| Dare | 30px, or 22px over 40 characters | 24px, or 22px |
| Day, start line | 24px | 18px |
| Main button | 22px | |
| Name | 18px, or 15px over 9 characters. Wraps, never cut off | |
| Fields | 18px. Never under 16px | |
| Status, lives, check-ins | 14px, or 13px in a crowd and on 320px | |
| Smallest text | 13px | |

Choosing the goal size:

- **Huge:** Latin letters and digits that fit on one line, 4.2em at most. "No sugar" is 4.1em.
  `src/lib/goal-size.ts` has the measured width of each letter.
- **Small:** over 24 characters.
- **Normal:** everything else, and every shorter goal in Thai or Burmese.

## Spacing and layout

- 8px steps, with 4px for tight pairs. 20px side margins, 16px on screens under 360px.
- One column, 480px at most, centered. Bands run the full width of the column.
- White lines, 6px thick, are the shelves and the top edge of the bottom panel.
- Corners: 18px on buttons, 14px on fields and bubbles, 6px on tags and the invite sign.
- Two kinds of screen height, split at 700px. Real phones with browser bars are the short kind.
- The bottom panel is pinned, clear of the home bar. On 320x568 it takes 178px, on 390x844 212px.
  Under 440px tall it is not pinned.
- Check phones at 320x568, 375x812, 390x844, 390x664 and 375x550.
- On the invite, the goal, start line, rule, dare and Google button fit without scrolling at 320x568,
  375x550 and 390x664, also with a 60-character goal and an 80-character dare.
  Only a Thai or Burmese goal that long, together with a dare that long, pushes the end of the rule below the fold.

## Characters

`design/mockups/crew.js` draws them. Port `crew()` and `hearts()` to one React component each.

- **Which one:** place in the join order, from 0. Shape is place mod 10, color is place mod 7.
  Rows are sorted differently on the board, but the character stays with the person.
- They are decoration, hidden from screen readers. The words beside them say everything.
- The same pose never means two things:

| Mood | When | Look |
|---|---|---|
| `done` | Checked in today | Arms up, big grin |
| `waiting` | Not yet today, 2 or 3 lives | Even places are sleepy, odd places look away |
| `last` | Not yet today, 1 life | Wide eyes, wobbly mouth, sweat |
| `out` | Out | Flat on the floor, X eyes, tongue out |
| `joined` | Before the start | Smiling, one hand up. `hold` has both hands up, under the invite sign |
| `winner` | Won | `done` with a crown |
| `spot` | Nobody yet | Dotted outline with a question mark |

- Each lost life adds a plaster, so 2 plasters is 1 life left. Someone who is out has none.

## Hearts

- Three hearts, always in this order: full ones, then lost ones.
- **Full:** red with an ink outline and a white glint. **Lost:** only the outline.
  **Last one:** red with the crew's eyes, so it differs by shape and not only by count.
- Always with words: "3 lives left", "2 lives left", "1 life left", "No lives left". Never "misses" or an X.
- Sizes: 22px in your panel, 18px elsewhere, 16px in a crowd.
- The rule is explained on signed-out Home and on the invite, with three hearts inside the sentence:
  - Home: "Pick a goal. Check in every day for 30 days. You get 3 lives and each missed day costs one.
    The first one out does a dare."
  - Invite: "Check in every day for 30 days. You get 3 lives and each missed day costs one. Lose all 3
    and you’re out."

## Who sees what

- **Invite headline:** "Alex wants you in", using the creator's nickname. If the creator has left,
  "Your friends want you in".
- **Invite, also in an in-app browser:** a quiet Privacy link at the end.
- **A started challenge, for a member:** the board without them, and them in the bottom panel.
- **A started challenge, for anyone who is not a signed-in member:** everyone on the board, on sky, with
  no "You" tag and no warning. The bottom panel has only buttons:

  | Visitor | Bottom panel |
  |---|---|
  | Signed out | "In this challenge? Sign in to check in." and Continue with Google |
  | Signed out, in-app browser | "Open in your browser to check in", the instructions, Copy link |
  | Signed in, not a member | "Too late to join, but you can watch." and Start a challenge |

- **"This challenge is full", signed out:** Start a challenge, then "Already in? Sign in." and the
  second-size Google button. In an in-app browser, only "Already in? Open in your browser." and Copy link.
- **A finished challenge, for anyone who is not a signed-in member:** the same page with only Start a
  challenge. In an in-app browser, "Open in your browser to start" and Copy link.
- **Signed-out Home in an in-app browser:** "Open in your browser to start" and Copy link replace
  both buttons.
- **Nobody joined at all:** "Nobody joined before Jan 1, and a challenge needs 2 people."

## Components

- **Header:** app name as one small line, then the goal, then "Day 12 of 30".
- **Start line:** "Starts Jan 1, in 8 days", and "Starts tomorrow" on the last day. Whole days in
  Bangkok, no ticking clock. Same size and place as the day.
- **Shelf:** everyone still in, standing on a white band with name, status, lives and check-ins.

  | People on it | Layout |
  |---|---|
  | 1 | Big, with the words beside them |
  | 2 or 4 | Two on each shelf |
  | 3, 5 or 6 | Three on each shelf |
  | 7 or more | A crowd: small, two on each line, all on white, hearts under the feet |

- **Status:** "Done today" with a tick, "Not yet today" with a dashed circle. The icon may go on 320px, the words never.
- **Order:** people still in come first, by most check-ins, then by who joined first. People who
  are out go below, latest out first.
- **Game over:** a fog band under the shelf for everyone who is out: "Out on day 6. 3 check-ins" and "No lives left".
  One person has the words beside them, more people go two on each line. Under a crowd, or from 5
  people, it uses the crowd layout. Whoever owes the dare gets a tilted ink tag, "Owes the dare" or
  "You owe the dare". The band is left out while nobody is out.
- **Dare band:** ink, with the dare in sun yellow. Last on the board.
- **Your panel:** your character standing on the main button, your name with a "You" tag, check-ins, your status
  in big letters, and a white bubble with your hearts and one line:

  | When | Status | Bubble line |
  |---|---|---|
  | Not yet, 2 or 3 lives | Not yet today | Miss today and you lose one |
  | Not yet, 1 life | Not yet today | One more miss and you’re out |
  | Checked in | Done today | Safe until tomorrow |
  | Out | Game over | Out on day 14 |
  | Before the start | You’re in | First check-in: Jan 1 |

  - The panel is equally high before and after a check-in. Both lines sit in the same grid cell and the
    other one is invisible (`visibility: hidden`), so the taller one always sets the height.
  - On the last day of a challenge, "Safe until tomorrow" would be wrong. Say "That was the last day".
  - When you are out, "You can watch, but not check in." goes above the buttons. If you owe the dare, a tilted
    ink tag "You owe the dare" sits on its own line above it. See `eliminated-dare.html`.
- **Finished:** the goal at 24px, then the result. With more than 3 winners, or names over 24 characters in
  total, use a count: "14 people won". You are on the shelf or in the Game over band with a "You" tag, not in
  a panel. The dare band says who owes the dare, or "no dare this time".

  | How it ended | Winner's status | Winner card | Under the result |
  |---|---|---|---|
  | After day 30 | Made it | Made it to day 30 | |
  | Early, one person left | Outlasted everyone | Outlasted everyone | It ended on day 22. |
  | Early, nobody left | Won. Out on day 22 | Outlasted everyone | It ended on day 22. |

  In the last case winners wear a crown but have no lives left, and are not under "Game over". "Out on
  day 22" never breaks across lines. If nobody won, there is no shelf, only the Game over band.
- **Invite sign:** the goal and start line on a tilted white sign, held up by the first two who joined.
  Beside them is a dotted spot, "You?", with the shape the next person gets. Anyone else is under
  "Also in", below the fold. The holders take whatever height is left: 90 to 176px, or at least 150px on tall screens.
- **Join:** also shows the dare band, because someone who is signed in never sees the invite.
- **Waiting alone:** two dotted spots and "Only you so far".
- **Fields:** heading as label, hint under it, 56px white box with an ink outline. Never a placeholder as
  the label. The nickname on the join screen is one big box with your character standing above it.
  Limits: goal 60 characters, dare 80, nickname 24.
- **Field error:** the box fills yellow, and an ink "!" and a sentence say what to do.
  Focus moves to the first bad field. If saving fails, show "That didn't save." above the button and
  keep what was typed.
- **Main button:** ink, 56px, 50px on short screens. "Saving…" on Soft while it saves, and nothing else changes.
  After check-in it turns white with a tick and "Done today".
- **Second button:** 2.5px ink outline, no fill. It sits right of the main button, 112px wide (96px on 320px), equally
  high, with its label on two lines.
- **Failed check-in:** the note above the buttons and "Try again". The character and page color stay as they were.
- **Quiet link:** underlined, 44px tall. For Leave, Privacy and Sign out.
- **Note:** a short line above the buttons, such as "That didn't save."
  After a failed or cancelled sign-in, return to the same page with "Sign-in didn't work. Try again."
- **Copy link:** says "Link copied" for 2 seconds. If copying fails, show the link as selectable text.
- **Google button:** Google's light style, 56px, 50px on short screens. As second button 48px, or 44px. Always full
  width. Keep its colors, Google Sans and `google-g.png`, which is cropped from Google's own
  download. Do not redraw the logo.
- **Your challenges:** full-width bands in the color of your status today, with your character, the goal, status,
  lives and the day number. No lives before the start or after the end.
- **Messages and loading:** `messages.html`. Loading shows three dotted spots on sky and "Loading the board", after half a second.
- **App icon:** the last heart, with eyes, on sun. See `design/mockups/icon.svg`. The heart stays
  inside a centered circle 80% of the width, because Android crops icons to a circle.
- **Focus:** 3px ink outline, 3px away. 2px away on fields. Inside the app name link and the bands on
  "Your challenges", so the edge of the screen does not cut it off.
- **Share card (January):** 1080 x 1920. No text in the top 250px or bottom 300px, where story apps put their
  own buttons. The dare line always names who owes it: "Sam owes the dare:", "Sam and Leo owe the
  dare:", "5 people owe the dare:" for three or more, or "Everyone owes the dare:". Never "First one out:"
  under someone else's name.

## Share texts

| When | Text |
|---|---|
| Invite | No sugar, 30 days from Jan 1. You in? |
| Nudge | No sugar, day 12. Checked in yet? |
| Out | I'm out of No sugar. Day 6. |
| Result | No sugar is over. See who won. (or "Nobody won.") |

## Motion

The check-in moment, 1 second in all. Play it only after the check-in is saved, not when the page is opened again later.

| Time | What |
|---|---|
| 0 to 510ms | Your character crouches and jumps. The happy face starts at 220ms |
| 510ms | It lands. Words and button change |
| 510 to 990ms | Sun yellow spreads as a circle from its feet, behind the page and in the panel. The crew hops once |

- Your character jumps over the dare for a moment. The panel does not change height and the page does not scroll.
- With reduced motion, show the final state at once.
- Buttons shrink to 97% while pressed. Nothing else moves.

## Not allowed

Gradients, purple, glass, glows, shadows, stock photos, 3D art, pixel art, and emoji as icons.
Rows of identical rounded cards. The Google logo is the only exception to our own drawing style.
