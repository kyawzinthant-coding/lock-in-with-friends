# Status

Where the project stands and what is next. Update this file in every pull request that changes either.
Why things are the way they are is in `docs/decisions.md`.

Last updated: 2026-12-25

## Now

The app is live at https://lockin.brianbuilt.site and has everything planned for launch.
The old address, https://lock-in-with-friends.vercel.app, still works, so links that were already sent keep working. A sign-in counts for one address only.
Pacts can start on Jan 1, so friends should get their links a few days before.

## Before inviting friends

- [ ] **Brian:** say which phones (iPhone, Android) and which apps (Messenger, TikTok, LINE) the phone test covered. Also try what it may have missed: joining as a second person and picking a date on the Create page.
- [ ] **Brian, Dec 26 to 28:** check in on the phone every day in the test pact below, with the account "Brian" and not "Kyaw".
- [ ] **Claude, Dec 29:** look at someone going out, and at a finished pact, on the live site. In the test pact "Test check-in", the account "Kyaw" stops checking in after Dec 25, so it is out from Dec 29. That ends the pact, because only "Brian" is left. "Brian" wins if they checked in at least once from Dec 26 to 28. Otherwise both go out and nobody wins. This does not have to hold up the invites.

## Tested on the live site

| Date | What | Result |
|---|---|---|
| 2026-12-24 | Google sign-in with two accounts, back to the same page with the goal and dare kept | Works |
| 2026-12-24 | Create, invite page, join as a second person, leave, sign out | Works |
| 2026-12-24 | Emails or user IDs in the public pact page | None found |
| 2026-12-24 | Link preview tags, web manifest, pages served from Singapore | Work |
| 2026-12-25 | First check-in, with two accounts. The board, the characters, the lives and Home are right, also after a reload and for the other person | Works |
| 2026-12-25 | Brian's phone test: sign in, create a challenge, open its link from a chat app. Brian did not say which phones and apps | Works |
| 2026-12-25 | The new address: Home, Create, privacy, an existing challenge, Google sign-in back to the same page | Works |

Only tested on a Mac against a stand-in for Supabase: missing a day, going out, and finished pacts.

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
| 10 | Notes on what was tested and shipped | `b7a9603` |
| 11 | "Challenge" on screen, familiar names on Home | `f3ca502` |
| 12 | New look: a character per friend, three hearts. The join screen shows the dare | `e03a2d3` |
| 13 | Notes on cloud sessions | `18680c6` |
| 14 | Notes on the first live check-in | `0826f76` |
| 15 | README | `81fb112` |
| 16 | Record the phone test | `7840ccb` |
| 17 | Contact address on the privacy page | `2276bf3` |

To undo one, revert its commit on a new branch and open a pull request. Claude does this when asked.

## Hosted services

| Service | What | Good to know |
|---|---|---|
| Vercel | Project `lock-in-with-friends`, with `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` | Every merge to `main` goes live by itself |
| Supabase | Project `lock-in-with-friends-dev`, free plan, Singapore | This is the live database, despite its name. Only Brian changes it. Do not revoke its signing keys during a pact, or pages can say "That didn't load" for up to an hour |
| GoDaddy | The domain `brianbuilt.site`, for one year, until Dec 2027. `lockin` points to Vercel, and the main address forwards to the app until there is a page for all of Brian's apps | A new address also has to be added in Vercel and in the Supabase redirect URLs, or Google sign-in fails there. When the domain ends, links that use it stop working |
| Google Cloud | Project `lock-in-with-friends`, published for everyone | The sign-in screen shows the Supabase address instead of the app name. Do not add a logo, because Google then has to review the app |

## Cloud sessions

Brian connected this repo to Claude Code on the web on 2026-12-24. Those sessions keep working while the Mac sleeps.

- **Good for:** small fixes, text changes and the January list. Start with "Read docs/status.md and continue".
- **Needs Brian's Mac:** the browser tests, and anything on the live site that needs Brian's Google accounts.
- **Not tried yet:** `scripts/merge-pr.sh` in the cloud. If it does not work there, leave the pull request open and merge it from the Mac.
- **No secret keys** in the cloud setup. The build and the unit tests do not need any.

## January

- [ ] A preview picture for each pact, and the two story cards, in the new look. They need their own plan.
- [ ] Browser tests on GitHub, first. They only run on Brian's Mac now, so work from a cloud session is not fully tested until this is done.
- [ ] Factory: drop the second review of the tester's tests, and the task review when a pull request has only one task.
- [ ] One more test: the share text when the winners went out themselves. The code is right, but no test covers it.

## Brian can decide any time

- **License:** the repo has none, so people can read the code but may not reuse it. MIT is the usual choice to allow that.
- **Security updates:** turn on Dependabot alerts in the GitHub repo settings. They warn when Next.js or another package needs a security update.
- **Branch protection on `main`:** the stand-in approved it, but Claude did not turn it on. It is outside the factory prompt's list and would also block Brian's own pushes to `main`.
- **Deleting an account mid-pact** removes that person and their check-ins, which can change the result. In a two-person pact, the other person then sees "didn't start". If the person who owes the dare is deleted, the dare moves to the next one out. The alternative is to keep an unnamed "Someone" in their place.

## Known and left as it is

- **Rare cases** (the reviewer rated them all low): a phone clock more than two minutes fast can miss the midnight update until people come back to the app. A check-in saved in the last second of a day shows the new day without a message. A hanging connection says "Saving…" until the browser gives up. After an expired sign-in, the typed nickname stays in the page address until the person signs in.
