#!/usr/bin/env bash
# The only way Claude merges a pull request. It refuses unless every rule passes.
# Usage: scripts/merge-pr.sh <pr-number>
set -euo pipefail

refuse() {
  echo "NOT MERGED: $1" >&2
  exit 1
}

[[ "${1:-}" =~ ^[0-9]+$ ]] || refuse "usage: scripts/merge-pr.sh <pr-number>"
number=$1

pr=$(gh pr view "$number" --json state,isDraft,baseRefName,mergeable,headRefOid,title,url)
field() { jq -r ".$1" <<<"$pr"; }
sha=$(field headRefOid)

[[ $(field state) == OPEN ]] || refuse "the pull request is not open"
[[ $(field isDraft) == false ]] || refuse "the pull request is a draft"
[[ $(field baseRefName) == main ]] || refuse "it targets $(field baseRefName), not main"
# GitHub works this out in the background, so UNKNOWN means "try again in a moment".
[[ $(field mergeable) == MERGEABLE ]] || refuse "merge state is $(field mergeable), so there are conflicts or GitHub is still checking"

# Everything below is read for this exact commit, not for "the latest".
# "ci" is the job name in .github/workflows/ci.yml.
runs=$(gh api "repos/{owner}/{repo}/commits/$sha/check-runs?per_page=100")
jq -e '.check_runs | any(.name == "ci")' <<<"$runs" >/dev/null || refuse "the ci check has not run on $sha"
bad=$(jq -r '.check_runs[] | select(.status != "completed" or .conclusion != "success") | "\(.name) (\(.conclusion // .status))"' <<<"$runs")
[[ -z $bad ]] || refuse "checks have not passed: $bad"

statuses=$(gh api "repos/{owner}/{repo}/commits/$sha/status?per_page=100")
jq -e '.statuses | any(.context == "code-review")' <<<"$statuses" >/dev/null || refuse "no code-review for the latest commit, $sha"
bad=$(jq -r '.statuses[] | select(.state != "success") | "\(.context) (\(.state))"' <<<"$statuses")
[[ -z $bad ]] || refuse "statuses have not passed: $bad"

# previous_filename catches a migration that was moved somewhere else.
files=$(gh api --paginate "repos/{owner}/{repo}/pulls/$number/files?per_page=100")
paths=$(jq -r '.[] | .filename, (.previous_filename // empty)' <<<"$files")
[[ -n $paths ]] || refuse "could not read the list of changed files"
if grep -q '^supabase/migrations/' <<<"$paths"; then
  refuse "it changes supabase/migrations/. Brian must update the live database first, then merge it on GitHub"
fi

# --match-head-commit makes GitHub refuse if a new commit arrived after the checks above.
gh pr merge "$number" --squash --match-head-commit "$sha"

merged=$(gh pr view "$number" --json mergeCommit --jq .mergeCommit.oid)
echo "MERGED: $(field title)"
echo "$(field url)"
echo "Merge commit: $merged"
echo "To undo it: git switch main && git pull && git switch -c revert/pr-$number && git revert $merged, then open a pull request."
