---
name: ship-pr
description: Put finished work on a branch, open a pull request, get the final review and merge it through scripts/merge-pr.sh. Use when a change is ready to ship.
---

# Ship a pull request

1. **Branch.** Never work on `main`. `git switch -c <type>/<short-name>`, for example `feat/pact-rules`. If the branch grew from one that was just squash merged, merge `origin/main` into it as a command of its own, and stop to resolve conflicts before running anything else.
2. **Commit.** Small commits with a message that says what changed and why. Look at `git status` first, and never add an `.env` file.
3. **Check.** Run every check CI runs, in the same order as `.github/workflows/ci.yml`. If you changed the hook or the merge script, run their tests too. Fix failures before pushing. Also run `git grep -nE '^(<<<<<<<|>>>>>>>)'`, which must find nothing, because CI does not notice conflict markers in text files.
4. **Push.** `git push -u origin <branch>`. Always name the branch.
5. **Open the pull request** with `gh pr create --base main`. Include a summary, the checks you ran with real results, and anything the reader should know.
6. **Wait for CI.** `gh pr checks <number> --watch`. If it fails, fix the cause and push again.
7. **Final review.** Review the exact commit that will be merged:

   ```bash
   sha=$(gh pr view <number> --json headRefOid --jq .headRefOid)
   mkdir -p .review && gh pr diff <number> > .review/pr.diff
   ```

   Call `code-reviewer` with the spec section, that SHA and `.review/pr.diff`. Your local checkout must be on that commit, because the reviewer also reads the files.
8. **Record the result** the reviewer gave, never your own opinion. Use `failure` for a FAIL:

   ```bash
   gh api repos/{owner}/{repo}/statuses/$sha -f context=code-review -f state=success -f description="code-reviewer: PASS"
   ```

   After a FAIL, fix, push and go back to step 6. A new commit has no status, so it always needs a new review. Allow at most 2 fix rounds, then stop for the real Brian. The `brian` agent cannot overrule a review.
9. **Merge.** `scripts/merge-pr.sh <number>`. If it refuses, stop and tell Brian why. Never work around it. Pull requests with migrations always stop here, because Brian must update the live database first.
10. **Tell Brian** what was merged and how to revert it. If Vercel is connected, watch the production deploy for the merge commit and tell Brian immediately if it failed.
