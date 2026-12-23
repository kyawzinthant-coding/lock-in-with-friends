# Prompt: build the software factory

Build a small software factory for this project using Claude Code agents, skills and hooks. Build only the factory. Do not write app code until the trial run in step 6.

## Context

- Read `docs/superpowers/specs/2026-12-23-2027-pact-design.md` first. If its status is not "approved", ask me to approve it before the trial run.
- Stack: Next.js, TypeScript, Tailwind, Supabase, Vercel, pnpm. Tests: Vitest and Playwright.
- No Figma. The `ui-designer` agent designs the UI as HTML mockups, starting from `docs/design-brief.md`.
- Check the current docs at code.claude.com/docs for agent, skill and hook formats. Do not rely on memory.
- I want to understand everything here. Keep each file short, and explain any non-obvious choice.

## Flow

1. Spec: `superpowers:brainstorming`, in the main chat. STOP for my approval.
2. Design, only if the feature adds or changes screens: the ui-designer makes mockups. STOP for my approval.
3. Plan: `superpowers:writing-plans`, split into small tasks. STOP for my approval.
4. For each task: the matching coder writes tests and code, then the reviewer checks the diff.
5. After all tasks: the tester checks the whole feature against the spec. If screens changed, the ui-designer compares the running app with the approved mockups.
6. Open a pull request. CI runs, and the reviewer does a final review of the whole pull request.
7. Merge automatically if every merge rule below passes. Otherwise STOP and tell me why.

The main chat runs this flow and calls the agents. Agents do not call other agents. Use this flow in place of `superpowers:subagent-driven-development`.

## Merge rules

Merge only through `scripts/merge-pr.sh`. The script refuses unless all of these are true:

- All CI checks passed. Missing or pending checks count as failed.
- The final review passed for the exact latest commit. Record the result as a GitHub commit status named `code-review`. Any new commit needs a new review.
- The pull request targets `main` and has no conflicts.
- It does not change `supabase/migrations/`. Those stop for me, because I must update the live database before the code that needs it goes live.

Squash merge, and use `--match-head-commit` so a late commit cannot slip in. After merging, tell me what was merged and how to revert it. Once Vercel is connected, also check that the production deploy succeeded. If it failed, tell me immediately.

## Agents, in `.claude/agents/`

- **ui-designer:** designs screens before any frontend code.
  - Output: static HTML and CSS mockups in `design/mockups/`, using realistic content and every state in the spec, plus one short `DESIGN.md` with colors, type, spacing and components. Mockups are references, not production code.
  - Skills: `ui-ux-pro-max:ui-ux-pro-max` for app layout, touch, forms and accessibility. `design-taste-frontend` for visual taste and plain copy only. That skill is made for marketing websites, so skip its page plans, hero sections, photo rules, random palette deals and finish gate.
  - If they disagree, this order wins: the spec, my feedback, `docs/design-brief.md`, `ui-ux-pro-max`, `design-taste-frontend`.
  - Take screenshots at 320, 375, 390 and 1440 wide, look at them, and fix problems before showing me.
  - Edits only `design/` and `DESIGN.md`. In the comparison step it reports mismatches, and frontend-coder fixes them.
- **backend-coder:** Supabase migrations, Postgres functions, row-level security, server code and shared rules. Works test-first.
- **frontend-coder:** screens and components, mobile first at 375px. Builds from the approved mockups and `DESIGN.md`, and does not invent a new look. Uses the generated database types and never changes the database. Preloads the `vercel-react-best-practices` skill.
- **code-reviewer:** gets the task, the spec section and the diff. Never edits files. Reports only real problems, with file, line, what breaks and severity. Checks security rules first. Ends with PASS or FAIL. Any problem that breaks behavior, security or the spec is a FAIL.
- **tester:** writes acceptance and end-to-end tests from the spec, before reading the implementation. Edits test files only. Reports app bugs instead of fixing them.

Every agent:

- has only the tools it needs, and no Agent tool
- uses my session's model
- returns a short report: what changed, the commands run with real results, and what is unfinished or uncertain
- never claims a check passed without running it, and never weakens a test to make it pass

## Skills, in `.claude/skills/`

- **build-feature:** runs the flow above. Run design first, then backend, then frontend, one task at a time. Allow at most 2 fix rounds per review, then stop and ask me. After each task, explain in 3 to 5 lines what was built and why, plus one question that checks I understood it. Do not wait for my answer before continuing.
- **ship-pr:** create a branch, make small commits with clear messages, run all checks, push, open a pull request with a summary and test results, get the final review, then run the merge script.

## Safety

Add a PreToolUse hook in `.claude/settings.json` that blocks:

- pushes to `main` and all force pushes
- merging in any way other than `scripts/merge-pr.sh`
- direct production Vercel deploys
- commands that change a remote Supabase database
- reading or committing `.env` files, except `.env.example`

Test the hook with sample inputs that should be blocked and allowed. Test the merge script against fake `gh` output for: CI failed, CI pending, no CI, review missing, review for an older commit, and a migration change. Never run the dangerous commands for real. Tell me what the hook and script cannot catch.

## CI

One GitHub Actions workflow on pull requests: install, lint, typecheck, unit tests, build. No AI, no deploy step and no production secrets. Vercel will handle deploys through its GitHub integration.

## Build order

1. Show me the file list with one line on each file. STOP for my approval.
2. Initialize git, then write a short `CLAUDE.md` with project rules and commands.
3. Create the agents, skills, merge script and hook. Test the hook and script.
4. Ask me for the repo name and whether it is public or private. Create it on GitHub only after I answer. Push the first commit to `main` before the hook is active, or give me the command to run.
5. Tell me if I need to restart Claude Code to load the new agents.
6. Trial run: use build-feature on one small task, the pact rules as pure TypeScript functions (misses, eliminations, ties, early finish, winners, who owes the dare). No UI and no database. Set up only the tooling this needs, plus the CI workflow.
7. Report what worked, what was slow or unnecessary, and what you would remove.
8. Then have ui-designer make only the first three screens in `docs/design-brief.md`. Show me the screenshots and how to open the mockups on my phone. STOP for my approval before designing the rest.

## Done when

- The hook and merge script tests pass.
- The trial run produces a reviewed pull request with green CI that merged through the script.
- The first three screens are ready for me to review.

Keep it minimal: no extra agents, dashboards, scripts or settings beyond this list.
