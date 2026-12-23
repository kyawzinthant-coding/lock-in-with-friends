# Decisions made while Brian was away

Brian handed over approvals on 2026-12-23. The `brian` agent now decides at each stop.
It is a stand-in: its approvals are not Brian's own, and Brian can overrule any of them.

## Waiting for the real Brian

These are more likely to delay the launch than the code. In the order to do them. Items 2, 3 and 5 need no setup, so they can be answered any time.

1. **Database:** merge pull request 3. Its migration is already applied to the development project, and the hosted checks are in the pull request. The app cannot be merged before that.
2. **Contact address** for the privacy page, where people ask for deletion. It will be public. The app cannot launch without it.
3. **App name:** confirm "Lock in with friends" before Google sign-in and Vercel are set up, because friends may see it in both.
4. **Accounts and settings,** which only Brian should handle:
   - Google Cloud: create the sign-in client, and publish the consent screen. In "Testing", only listed people can sign in.
   - Supabase: add the Google client ID and secret, and allow the return address `/auth/callback` with a `?next=` part.
   - Vercel: create the project, and add the Supabase address and key.
5. **Launch without some images?** Can we launch with a text link preview and one fixed image, and add the per-pact preview and the story images in January? The stand-in recommends yes. It delays two things the spec lists under "Sharing", so only Brian can decide. Until then they stay in scope and are built last.

Not blocking anything:

- **Which database at launch:** if friends use `lock-in-with-friends-dev`, the hook's exception must be removed before the first real pact. If launch gets its own project, the migration must be applied there too.
- **Branch protection on `main`:** the stand-in approved it, but Claude did not turn it on. It is outside the factory prompt's list and would also block Brian's own pushes to `main`.
- **The look:** see `design/screenshots/board-done-390.png` and `invite-390.png`.
- **Security updates:** turn on Dependabot alerts in the GitHub repo settings. They warn when Next.js or another package needs a security update.
- **Deleting an account mid-pact** removes that person and their check-ins, which can change the result. In a two-person pact, the other person then sees "didn't start". If the person who owes the dare is deleted, the dare moves to the next one out. The alternative is to keep an unnamed "Someone" in their place.

- **Rare cases left as they are** (reviewer rated all low): a phone clock more than two minutes fast can miss the midnight update until people come back to the app. A check-in saved in the last second of a day shows the new day without a message. A hanging connection says "Saving…" until the browser gives up. After an expired sign-in, the typed nickname stays in the page address until the person signs in.

## Decided

| Date | Question | Decision | By |
|---|---|---|---|
| 2026-12-23 | Spec, file list, public repo | Approved. Launch before Dec 29 | Brian |
| 2026-12-23 | Trial plan for the pact rules | Approved | Brian |
| 2026-12-23 | App name on screen | "Lock in with friends". "Pact" stays the word for the thing | brian agent |
| 2026-12-23 | Database for development | A hosted Supabase project. No Docker | Brian |
| 2026-12-23 | Look of the first three screens | Approved with six fixes. Brian should still look at the board and invite | brian agent |
| 2026-12-23 | Invite start line | Date and days left, such as "Starts Jan 1, in 9 days" | brian agent |
| 2026-12-23 | Remaining screens | Look approved. Missing states sent back to the designer | brian agent |
| 2026-12-23 | Opening a started pact without being a member | Always show the board, not a "Too late to join" page. Signed-out members get a way to sign in and check in | brian agent |
| 2026-12-23 | Pacts that end early | Winners "Outlasted everyone" instead of "Made it to day 30" | brian agent |
| 2026-12-23 | Order of members on the board | Still in first, by most check-ins, then joining order. People who are out go below, latest first | brian agent |
| 2026-12-23 | Build order | Eliminated and Finished pages can follow within three days of the first start date. Images come last | brian agent |
| 2026-12-23 | Finished pact seen by someone who is not a member | Same page with only "Start a pact" | Claude, small gap in the design |
| 2026-12-23 | Full pact inside an in-app browser | Only "Already in? Open in your browser." and "Copy link" | Claude, small gap in the design |
| 2026-12-23 | App plan | Approved after nine changes. Endings ship as a second pull request | brian agent |
| 2026-12-23 | Tab left open past midnight | The page refreshes when people come back to it. A late tap is refused with a short message | brian agent |
| 2026-12-23 | Name on the invite | The database says who created the pact, so "Aung wants you in" is always true. Replaces the idea of using the first person on the list | Claude, agreed by brian agent |
| 2026-12-23 | Database plan | Approved with six changes, for writing and testing the code only | brian agent |
| 2026-12-23 | Database tests | Run in PGlite, a Postgres inside Node. The app itself uses only Supabase | brian agent |
| 2026-12-23 | Text limits | Goal 60 characters, dare 80, nickname 24 | brian agent |
| 2026-12-23 | Joining twice, creator leaving | Joining twice changes nothing. The creator can leave before the start | brian agent |
| 2026-12-23 | Supabase setup | A new free organization, and the project `lock-in-with-friends-dev` in Singapore. The hook allows `supabase db push` to that project only | Brian |
| 2026-12-23 | Pull request 3's migration | Claude may apply it to that project | Brian |
