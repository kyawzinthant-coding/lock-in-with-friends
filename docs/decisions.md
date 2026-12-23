# Decisions made while Brian was away

Brian handed over approvals on 2026-12-23. The `brian` agent now decides at each stop.
It is a stand-in: its approvals are not Brian's own, and Brian can overrule any of them.

## Waiting for the real Brian

- **GitHub permission, blocks every pull request:** run `gh auth refresh -h github.com -s workflow`. Without it, GitHub refuses pushes that contain `.github/workflows/ci.yml`.
- **App name:** confirm "Lock in with friends" before Google sign-in and Vercel are set up, because friends may see it in both.
- **Branch protection on `main`:** the stand-in approved it, but Claude did not turn it on. It is outside the factory prompt's list and would also block Brian's own pushes to `main`.
- **Accounts:** create the Supabase, Vercel and Google Cloud projects.
- **Docker Desktop:** start it, so the database can be tested on this Mac.

## To fix before real keys exist

- The hook lets a Grep call with a broad glob, such as `*`, search `.env` files. Found in the final review of the pact rules.

## Decided

| Date | Question | Decision | By |
|---|---|---|---|
| 2026-12-23 | Spec, file list, public repo | Approved. Launch before Dec 29 | Brian |
| 2026-12-23 | Trial plan for the pact rules | Approved | Brian |
| 2026-12-23 | App name on screen | "Lock in with friends". "Pact" stays the word for the thing | brian agent |
