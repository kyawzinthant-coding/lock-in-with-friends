# Status

Where the project stands and what is next. Update this file in every pull request that changes either.
Why things are the way they are is in `docs/decisions.md`.

Last updated: 2026-12-24

## Now

The app is live at https://lock-in-with-friends.vercel.app and has everything planned for launch.
Pacts can start on Jan 1, so friends should get their links a few days before.

## Before inviting friends

- [ ] **Claude:** the new look Brian picked, a character per friend with three hearts. See "Words and look" in the spec. The plan is `docs/superpowers/plans/2026-12-24-fresh-look.md`. If it is not merged by the end of Dec 27, invite friends with the current look and ship this when it is ready.
- [ ] **Brian, when ready:** a real contact address for the privacy page. Brian chose to leave it blank for now, so the page says it is coming. Claude then adds it in `src/app/privacy/page.tsx`.
- [ ] **Brian:** try it on a real iPhone and a real Android phone. Sign in, join as a second person, pick a date on the Create page. From Dec 26, also check in on the phone, in the test pact below.
- [ ] **Brian:** open a pact link from Messenger, TikTok and LINE.
- [ ] **Claude, Dec 25:** first check-in on the live site. The pact "Test check-in" starts that day, and both of Brian's accounts are in it. Check in with each, reload, and look at the board, the stamp and Home. It cannot be left after it starts, so it stays on Home in both accounts.

## Tested on the live site

| Date | What | Result |
|---|---|---|
| 2026-12-24 | Google sign-in with two accounts, back to the same page with the goal and dare kept | Works |
| 2026-12-24 | Create, invite page, join as a second person, leave, sign out | Works |
| 2026-12-24 | Emails or user IDs in the public pact page | None found |
| 2026-12-24 | Link preview tags, web manifest, pages served from Singapore | Work |

Only tested on a Mac against a stand-in for Supabase: checking in, going out, and finished pacts.

## Shipped

| Pull request | What | Commit on `main` |
|---|---|---|
| 1 | Pact rules | `8356105` |
| 2 | Design of every screen, tighter safety hook | `a0d01db` |
| 3 | Database | `7d0bc19` |
| 4 | Hook lets Claude apply migrations, removed again in 8 | `da19132` |
| 5 | The app: create, join and check in | `d1fff45` |
| 6 | Run in Singapore | `ba450fd` |
| 7 | Page for a finished pact | `2dfaaf2` |
| 8 | Claude can no longer change the live database | `c18b00e` |
| 9 | False share text fixed, two tests tightened | `e7a3ddf` |

To undo one, revert its commit on a new branch and open a pull request. Claude does this when asked.

## Hosted services

| Service | What | Good to know |
|---|---|---|
| Vercel | Project `lock-in-with-friends`, with `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` | Every merge to `main` goes live by itself |
| Supabase | Project `lock-in-with-friends-dev`, free plan, Singapore | This is the live database, despite its name. Only Brian changes it. Do not revoke its signing keys during a pact, or pages can say "That didn't load" for up to an hour |
| Google Cloud | Project `lock-in-with-friends`, published for everyone | The sign-in screen shows the Supabase address instead of the app name. Do not add a logo, because Google then has to review the app |

## January

- [ ] A preview picture for each pact, and the two story cards. They need their own plan.
- [ ] Browser tests on GitHub. They only run on Brian's Mac now.
- [ ] Factory: drop the second review of the tester's tests, and the task review when a pull request has only one task.
- [ ] One more test: the share text when the winners went out themselves. The code is right, but no test covers it.

## Brian can decide any time

- **Security updates:** turn on Dependabot alerts in the GitHub repo settings. They warn when Next.js or another package needs a security update.
- **Branch protection on `main`:** the stand-in approved it, but Claude did not turn it on. It is outside the factory prompt's list and would also block Brian's own pushes to `main`.
- **Deleting an account mid-pact** removes that person and their check-ins, which can change the result. In a two-person pact, the other person then sees "didn't start". If the person who owes the dare is deleted, the dare moves to the next one out. The alternative is to keep an unnamed "Someone" in their place.

## Known and left as it is

- **Rare cases** (the reviewer rated them all low): a phone clock more than two minutes fast can miss the midnight update until people come back to the app. A check-in saved in the last second of a day shows the new day without a message. A hanging connection says "Saving…" until the browser gives up. After an expired sign-in, the typed nickname stays in the page address until the person signs in.
