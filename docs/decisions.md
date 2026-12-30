# Decisions

Brian handed over approvals on 2026-12-23. The `brian` agent now decides at each stop.
It is a stand-in: its approvals are not Brian's own, and Brian can overrule any of them.

What is still open is in `docs/status.md`.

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
| 2026-12-24 | App name | "Lock in with friends" | Brian |
| 2026-12-24 | Images | Launch with one fixed preview picture. The per-pact preview and story cards follow in January | Brian |
| 2026-12-24 | Database at launch | Friends use `lock-in-with-friends-dev` | Brian |
| 2026-12-24 | Contact for deletion requests | A dummy address for now | Brian |
| 2026-12-24 | Where "One more miss and you're out" shows | Only in the bottom bar, above the button | brian agent |
| 2026-12-24 | App name as a link to Home | On every pact screen except the invite. Not on Create, where a stray tap could lose typed text | brian agent |
| 2026-12-24 | Where the app runs | Singapore, in `vercel.json`, next to the database. A check-in makes four database calls in a row | Claude, from the final review |
| 2026-12-24 | Changing the live database | The hook's exception for `lock-in-with-friends-dev` is gone. From now on Brian applies database changes | Brian |
| 2026-12-24 | First live check-in | A test pact with both of Brian's accounts, starting Dec 25 | Brian |
| 2026-12-24 | Keeping track | `docs/status.md`, updated in every pull request that changes what is done or next | Brian |
| 2026-12-24 | The word for the thing | "Challenge" on screen, because "pact" was not clear on first read. Code and links keep "pact" | Brian |
| 2026-12-24 | Names in the Home example | Alex, Mia and Sam instead of Myanmar names | Brian |
| 2026-12-24 | New look | A mix of The crew (a character per friend) and Three lives (hearts). Not the stamp card | Brian |
| 2026-12-24 | Finished design of the new look, and its plan | Approved, once your own panel says "You owe the dare" and the invite is tested with only the creator joined | brian agent |
| 2026-12-24 | If the new look is late | Not merged by the end of Dec 27: invite friends with the current look | brian agent |
| 2026-12-24 | The finished pictures of the new look | "Looks good", no changes | Brian |
| 2026-12-24 | The dare on the join screen | Shown, although the approved picture did not have it. The spec asks for it, and a friend who is signed in never sees the invite | Claude, from the spec |
| 2026-12-24 | Contact address on the privacy page | Blank for now. The page says it is coming, instead of showing an address nobody reads | Brian |
| 2026-12-25 | Contact address on the privacy page | Brian's own Gmail address, so deletion requests reach someone. It is only written in `src/app/privacy/page.tsx` | Brian |
| 2026-12-25 | Own domain | `brianbuilt.site`, with a subdomain for each app. This app is `lockin.brianbuilt.site`. For one year only | Brian |
| 2026-12-31 | Visitor count | Vercel Web Analytics, as a script tag without a new package. It never gets a challenge link or typed words, and the privacy page says that visits are counted | Brian asked for it, Claude chose how |
