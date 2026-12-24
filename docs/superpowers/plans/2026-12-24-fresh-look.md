# Fresh Look Implementation Plan

> **For agentic workers:** Run this with the project's `build-feature` skill. Every task is for `frontend-coder`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The running app looks like the new mockups: a cartoon character per friend, with three hearts.

**Architecture:** Only the screens change. The database, server actions, sign-in and rules stay as they are. `getPactView` gains the few plain values the new screens need, and two new components draw the characters and hearts from those values.

**Tech Stack:** Next.js 16.5, React 19, TypeScript 6, Tailwind 4. No new packages.

**Spec:** "Words and look" in `docs/superpowers/specs/2026-12-23-2027-pact-design.md`. **Look:** `DESIGN.md` and `design/mockups/`, exact values in `design/mockups/styles.css`.

**Branches:** Task 1 on `feat/fresh-look`. Tasks 2 and 3 start from it, each in its own work folder, and are merged back into it. One pull request.

**Cutoff:** If this is not merged by the end of Dec 27, Bangkok time, friends are invited with the current look, and this ships when it is ready. Do not skip tests or reviews to make the date.

## Global Constraints

- Match the mockups. `DESIGN.md` says what each state shows, who sees it, and the exact words.
- "Status is always written in words too, never shown by face or color alone." Characters and hearts are hidden from screen readers.
- "A character comes from the member's place in the join order, so it is calculated and never stored."
- "Never show success before it is saved." The check-in moment starts only after the server said yes.
- "Tap targets are at least 44px. Inputs use 16px text." The main button is at the bottom, clear of the safe area.
- No sideways scrolling at 320px. Nothing on screen says "pact".
- Characters and hearts render on the server where the screen does. No component becomes a client component only for the look.
- Behavior stays the same: saving, failing, retrying, midnight, sharing and sign-in. A test may change its words or how it finds something, but it must still check the same fact. List every test that changes in more than wording.

## Review Focus

- A big group sorted by check-ins: every friend keeps the same character on the board, in the panel, on Home and on the finished page.
- A failed or late check-in: no jump and no yellow. Only the note above the buttons makes the panel taller, as in `messages.html`.
- The page is opened again after a check-in: yellow and "Done today" at once, without the animation.
- Long names, 60-character goals, Thai and Burmese on a 320px phone: nothing is cut off or overlaps, and "Out on day 22" stays on one line.
- A very short window, such as a phone on its side: the panel is not pinned and everything can be reached.

---

### Task 1: Characters, hearts, shared parts and the daily board

**Files:**
- Create: `src/components/crew.tsx`, `src/components/hearts.tsx`
- Modify: `src/lib/pact-view.ts`, `src/lib/goal-size.ts` and their tests, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/manifest.ts`, the shared files in `src/components/`, `src/app/p/[slug]/{page,playing,watching,day-header}.tsx`
- Delete: what nothing uses any more
- Test: `e2e/board.spec.ts`, `e2e/acceptance.spec.ts`, `e2e/words.spec.ts`

**Interfaces:**
- Produces: `MemberRow` gains `place: number` (0 for the first who joined, set before the rows are sorted) and `lives: number` (`MAX_MISSES - misses`). `misses` goes if nothing uses it.
- Produces: `livesText(lives: number): string` in `src/lib/status.ts`, "3 lives left", "1 life left", "No lives left".
- Produces: `<Crew place mood lost />` with `mood: 'done' | 'waiting' | 'last' | 'out' | 'joined' | 'hold' | 'winner' | 'spot'`, and `<Hearts lives />`. Both ported from `design/mockups/crew.js`.
- Produces: `moodOf(row: MemberRow): Mood`, one place that turns a row into a face, for every screen.
- Produces: the page color, sky, sun or fog, chosen by the screen and shared by the whole page, the bottom panel and the browser's `theme-color`.
- Produces: the shelf, crowd and Game over bands, the dare band, the member panel, header, buttons, quiet links and bottom bar in the new look, for Tasks 2 and 3.

- [ ] Write failing unit tests: `place` stays with the person after sorting, also when someone out joined first; `lives` is 3, 2, 1 and 0 for 0 to 3 misses; `livesText` for each; `moodOf` for each status; `goalSize` with the new widths ("No sugar" huge, "Runner" by the table, over 24 characters small, Thai and Burmese never huge).
- [ ] Implement them.
- [ ] Port the characters and hearts. Compare all ten shapes, seven colors and eight moods side by side with `crew.js`.
- [ ] Replace the colors, fonts and sizes. Fonts through `next/font/google`: Bagel Fat One, Figtree, and the Noto Sans fallbacks for Thai and Myanmar.
- [ ] Update the board tests first, see them fail, then build the board for a member (not yet, done, saving, failed, last life, out), for a visitor (signed out, in an in-app browser, signed in) and while loading.
- [ ] Test on a running board: a member who is out and owes the dare sees "You owe the dare" in their panel (`eliminated-dare`), and one who is out but does not owe it never does. The two checks that exist today, in `board.spec.ts` and `acceptance.spec.ts`, may look in the new place but stay. At 320x568 the names and status of the first shelf still show above that panel.
- [ ] Build the check-in moment from the "Motion" table. Tests: it plays once after a saved check-in, not after a reload, not after a failure, and not with reduced motion; the panel is equally high before and after.
- [ ] Screens from Tasks 2 and 3 must still work and pass their tests, even if they look half finished.

### Task 2: Before the start

**Files:**
- Modify: `src/app/p/[slug]/{invite,join,join-form,waiting,waiting-actions,did-not-start,full}.tsx`, `src/app/new/*.tsx`, `src/app/not-found.tsx`, `src/app/error.tsx`, `src/components/{field,joined-list,message,open-in-browser,copy-link}.tsx`
- Test: `e2e/before-start.spec.ts`, `e2e/create.spec.ts`, `e2e/sign-in.spec.ts`

**Interfaces:** Consumes everything Task 1 produces.

- [ ] Update the tests first: the new rule text on the invite, "Also in", the "You?" spot, "First check-in: Jan 1".
- [ ] Build the screens in `invite`, `open-in-browser`, `join`, `waiting`, `waiting-alone`, `create`, `create-errors` and `messages`.
- [ ] Test: at 320x568, 375x550 and 390x664 the goal, start line, rule, dare and Google button all show without scrolling, with a 60-character goal, an 80-character dare and 19 members, and with a Thai goal. Also with only the creator joined: they hold the sign, "You?" stands beside them, and nothing overlaps.

### Task 3: Home, results, privacy and pictures

**Files:**
- Modify: `src/app/{signed-out-home,signed-in-home}.tsx`, `src/app/p/[slug]/finished.tsx`, `src/app/privacy/page.tsx`, `src/app/{icon.svg,apple-icon.png,opengraph-image.png,opengraph-image.alt.txt}`, and other icons the manifest uses
- Test: `e2e/home.spec.ts`, `e2e/finished.spec.ts`, `e2e/link-preview.spec.ts`

**Interfaces:** Consumes everything Task 1 produces.

- [ ] Update the tests first: the new pitch, the example without check-in counts, lives and page color on "Your challenges", crowns and Game over on the finished page.
- [ ] Build the screens in `home-signed-out`, `home-signed-in`, `home-empty`, `finished`, `finished-early`, `finished-no-dare`, `finished-nobody-wins` and `privacy`.
- [ ] On the privacy page, remove the placeholder `privacy@example.com`, because nobody reads it. Under "How to delete it" say: "We’re still setting up a contact address. It will be here soon. Once you write to us from the email you sign in with, we’ll remove your sign-in details, nicknames and check-ins." Keep the sentence about goals and dares. Test that no `example.com` address is on the page.
- [ ] Export the pictures from `design/mockups/icon.svg` and `design/link-preview.html` at the sizes the current files have.

### After the tasks

- [ ] `tester` writes acceptance tests from the spec section, and `ui-designer` compares the running app with the mockups.
- [ ] Update `docs/status.md` and `docs/decisions.md`, then ship with `ship-pr`.
