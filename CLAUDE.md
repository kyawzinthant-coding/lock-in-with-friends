# 2027 Pact

Friends make a 30-day pact, check in daily, and the first one out does a dare.

- Where things stand: `docs/status.md`. Read it first, and update it in every pull request that changes what is done or next.
- What to build: `docs/superpowers/specs/2026-12-23-2027-pact-design.md`. The spec wins over every other document.
- How it looks: `DESIGN.md` and `design/mockups/` once approved, `docs/design-brief.md` until then.
- Stack: Next.js, TypeScript, Tailwind, Supabase, Vercel, pnpm, Vitest, Playwright.

## Workflow

- Build features with the `build-feature` skill. Ship them with the `ship-pr` skill.
- Never push to `main`. Merge only with `scripts/merge-pr.sh <pr-number>`.
- Name the branch when pushing: `git push -u origin <branch>`. The hook blocks a bare `git push`.

## Rules

- Days change at midnight in Bangkok (`Asia/Bangkok`). The database clock decides, not the phone's.
- Misses, eliminations and winners are calculated from check-ins, never stored.
- All writes go through Postgres functions. Row-level security blocks direct writes.
- Never send user IDs or emails to the browser in public responses.
- Never read or commit `.env` files. Document new variables in `.env.example`.
- Write the failing test first. Never weaken a test to make it pass.
- Keep dependencies few. Ask Brian before adding one the plan does not name.

## Commands

- `pnpm install`: install dependencies.
- `pnpm dev`: run the app while you work on it.
- `pnpm build`: build the app for production.
- `pnpm start`: run the built app.
- `pnpm lint`: check the code with ESLint.
- `pnpm typecheck`: check types with TypeScript.
- `pnpm test`: run the unit tests in `src`.
- `pnpm e2e`: build the app and run the tests in `e2e` in this Mac's Chrome. CI does not run them.
  Faster: `pnpm build`, then `pnpm playwright test --fully-parallel --shard=1/2 --output=test-results/1` and part 2 side by side.
- `node --test .claude/hooks/*.test.mjs scripts/*.test.mjs`: test the hook and merge script. Run it after changing either.
