# Decisions made while Brian was away

Brian handed over approvals on 2026-12-23. The `brian` agent now decides at each stop.
It is a stand-in: its approvals are not Brian's own, and Brian can overrule any of them.

## Waiting for the real Brian

- **GitHub permission, blocks every pull request:** run `gh auth refresh -h github.com -s workflow`. Without it, GitHub refuses pushes that contain `.github/workflows/ci.yml`.
- **App name:** confirm "Lock in with friends" before Google sign-in and Vercel are set up, because friends may see it in both.
- **Branch protection on `main`:** the stand-in approved it, but Claude did not turn it on. It is outside the factory prompt's list and would also block Brian's own pushes to `main`.
- **Supabase login:** run `npx supabase login`. Claude found no login on this Mac.
- **Hook change for Supabase:** the hook still blocks changes to every hosted database. Allow `supabase db push` to the development project only.
- **Accounts:** create the Vercel and Google Cloud projects.

## For Brian to look at, nothing is blocked

- **Deleting an account mid-pact** removes that person and their check-ins, which can change the result. In a two-person pact, the other person then sees "didn't start". If the person who owes the dare is deleted, the dare moves to the next one out. The alternative is to keep an unnamed "Someone" in their place.

## Decided

| Date | Question | Decision | By |
|---|---|---|---|
| 2026-12-23 | Spec, file list, public repo | Approved. Launch before Dec 29 | Brian |
| 2026-12-23 | Trial plan for the pact rules | Approved | Brian |
| 2026-12-23 | App name on screen | "Lock in with friends". "Pact" stays the word for the thing | brian agent |
| 2026-12-23 | Database for development | A hosted Supabase project. No Docker | Brian |
| 2026-12-23 | Look of the first three screens | Approved with six fixes. Brian should still look at the board and invite | brian agent |
| 2026-12-23 | Invite start line | Date and days left, such as "Starts Jan 1, in 9 days" | brian agent |
| 2026-12-23 | Database plan | Approved with six changes, for writing and testing the code only | brian agent |
| 2026-12-23 | Database tests | Run in PGlite, a Postgres inside Node. The app itself uses only Supabase | brian agent |
| 2026-12-23 | Text limits | Goal 60 characters, dare 80, nickname 24 | brian agent |
| 2026-12-23 | Joining twice, creator leaving | Joining twice changes nothing. The creator can leave before the start | brian agent |
