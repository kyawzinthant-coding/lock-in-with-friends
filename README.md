# Lock in with friends

Pick a goal, name a dare, and send your friends the link. Everyone checks in once a day for 30 days. You have three lives, and each missed day costs one. The first one out does the dare.

**Try it: [lock-in-with-friends.vercel.app](https://lock-in-with-friends.vercel.app)**

| Invite | Every day | The end |
|---|---|---|
| <img src="design/screenshots/invite-390x664.png" width="240" alt="Invite page: Alex wants you in, for No sugar. First one out sings karaoke at Siam."> | <img src="design/screenshots/board-done-390x664.png" width="240" alt="Daily board on day 12: each friend is a character with up to three hearts. Sam is out and owes the dare."> | <img src="design/screenshots/finished-390x664.png" width="240" alt="Finished challenge: Alex, Leo and Mia won, and Sam owes the dare."> |

These pictures are the design mockups that the app is built from.

## The rules

- A challenge has 2 to 20 people. Joining closes when it starts.
- You can only check in for today, once. A new day starts at midnight in Bangkok.
- The third missed day knocks you out.
- It ends after day 30, or earlier if one person or nobody is left. Everyone still in wins. If nobody is, the last ones out win.
- The first one out owes the dare. If several people go out on that same day, they all do it. If that is everyone, nobody wins.

## How it is built

| Part | Tool |
|---|---|
| App | Next.js, React, TypeScript, Tailwind CSS |
| Database and Google sign-in | Supabase (Postgres) |
| Hosting | Vercel |
| Tests | Vitest, Playwright, PGlite |

```
phone  →  Next.js on Vercel  →  Postgres functions in Supabase  →  tables
```

The browser never talks to the database. Our server calls six Postgres functions, such as `join_pact` and `check_in`, and they are the only way to the tables.

A few decisions that shaped the code:

- **Misses are calculated, never stored.** The database only saves check-ins. Lives, who is out and who won are worked out from them each time, in [`src/lib/pact-rules.ts`](src/lib/pact-rules.ts). No nightly job is needed, and no saved result can become wrong.
- **The database decides what day it is.** Changing the clock on your phone does not get you an extra day.
- **The rules live next to the data.** The functions check who you are, whether the challenge has started and whether you are out. Row-level security blocks everything else. It is all in [one migration](supabase/migrations/20261223000000_pacts.sql).
- **Anyone with the link can look, so little is shown.** Links are hard to guess, and the page never includes emails or user IDs.
- **"Done today" only appears after the server has saved it.**
- **Links get opened inside chat apps, where Google refuses sign-in.** The app notices the ones it knows and explains how to open your normal browser.

The code says "pact" where the screen says "challenge". The word changed late, and keeping the old one in the code meant that links already sent kept working.

## Built with AI agents

I built this with [Claude Code](https://claude.com/claude-code), set up as a small software factory. The instructions are in this repo:

- [`.claude/agents`](.claude/agents): a designer, two coders, a reviewer and a tester, plus a stand-in that answers product questions when I am away.
- [`.claude/skills`](.claude/skills): the steps from an idea to a merged pull request.
- [`.claude/hooks/guard.mjs`](.claude/hooks/guard.mjs): blocks risky commands, such as pushing to `main` or changing the live database.
- [`scripts/merge-pr.sh`](scripts/merge-pr.sh): the only way Claude may merge. It refuses unless the checks and a review passed for that exact commit, and it leaves database changes to me.

The [spec](docs/superpowers/specs/2026-12-23-2027-pact-design.md), the [design rules](DESIGN.md) and the [decision log](docs/decisions.md) show how it got here.

## Run it yourself

You need Node 24, pnpm, a free Supabase project and, for the browser tests, Google Chrome.

1. Run `pnpm install`.
2. In the Supabase SQL editor, run the file in `supabase/migrations`.
3. In Google Cloud, create an OAuth client for a web application. Its redirect URI is the callback URL shown on the Google provider page in Supabase.
4. In Supabase, turn on the Google provider with that client, and add `http://localhost:3000/**` to the redirect URLs.
5. Copy `.env.example` to `.env.local` and fill in both values.
6. Run `pnpm dev` and open http://localhost:3000.

The tests need no Supabase project. They run the real migration in PGlite, a Postgres that runs inside Node.

| Command | What it does |
|---|---|
| `pnpm lint` and `pnpm typecheck` | Check the code |
| `pnpm test` | Run the unit and database tests |
| `pnpm e2e` | Build the app and test it in Chrome |

## What is next

The current state and the plans are in [`docs/status.md`](docs/status.md).
