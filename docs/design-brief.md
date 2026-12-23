# 2027 Pact: Design Brief

A starting direction proposed by Claude. Brian has not approved the look yet.
The rules and screen states come from the design spec, which wins if they disagree.

Name on screen: "Lock in with friends". "Pact" is the thing friends join. The goal is
the headline on pact pages and share cards, with the app name as one small line. The
name is large only on signed-out Home, where it may wrap to two lines. Home-screen
icon label: "Lock in".

## Feel

Friends in their 20s in Bangkok open a link from a group chat. It should feel like
a scoreboard for an inside joke: playful, a bit ruthless, very easy to read. It
should not look like a corporate dashboard, a wellness app or a marketing site.

## Layout

- Phone first: 390 x 844, and it must also work at 375 and 320 wide.
- One column, 20px side margins, 8px spacing system.
- Main action fixed at the bottom, full width, 56px tall, clear of the safe area.
- Tap targets at least 44px. Inputs use 16px text.
- Desktop is the same column, centered, 480px at most.

## Style

- Yellow #FFD23F, ink #171717, white #FFFFFF, light gray #F4F4F1.
- Green #147A4B only for "done". Red #D92D20 only for misses and "out". Always pair
  them with a word or icon.
- Yellow fills the large header area. The board sits on white.
- Main button: ink background, white text, 14px corner radius.
- Headings and big numbers: Bricolage Grotesque, bold. Everything else: Instrument
  Sans. Names fall back to Noto Sans Thai and Noto Sans Myanmar.
- The day number is the largest thing on the board.
- Members are rows with thin dividers, not floating cards.
- Misses are three marks per person that fill in red, like strikes.
- No gradients, purple, glass effects, glows, stock photos, 3D art or emoji as icons.

## First three screens

**1. Active board, seen by May before checking in**

- Goal "No sugar", "Day 12 of 30"
- Aung: 12 check-ins, 0 misses, done today
- Su: 11 check-ins, 0 misses, not yet today
- May (You): 9 check-ins, 2 misses, not yet today, "One more miss and you're out"
- Ko Ko: out on day 6, 3 misses, muted but readable, owes the dare
- "First one out: sing karaoke at Siam"
- Main button "I did it today", secondary button "Nudge the group"

**2. After check-in**

- May has 10 check-ins and is done today. The main button becomes "Done today".
- A short stamp animation, under 400ms. Respect reduced motion.

**3. Invite page, signed out, before the pact starts**

- "Aung wants you in", the goal, the dare, "Starts Jan 1", joined: Aung and Su
- "Check in daily for 30 days. Miss 3 and you're out."
- Google's official "Continue with Google" button

## Remaining screens

Home signed out, home signed in (with empty state), create (with field errors),
join with nickname, waiting to start, open in your browser, eliminated, finished,
loading and error states, two 1080 x 1920 share cards, and the desktop board.

## Look check

1. Can you tell within two seconds whether you've checked in today?
2. Is the main button easy to reach with a thumb?
3. Would someone screenshot this and send it to friends?
