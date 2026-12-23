---
name: build-feature
description: Take a feature from spec to a shipped pull request using this project's agents, with Brian's approval at each stage. Use when asked to build or change a feature.
argument-hint: "<feature or task>"
---

# Build a feature

Feature: $ARGUMENTS

You, the main chat, run this flow and call the agents. Agents do not call other agents. Use this in place of `superpowers:subagent-driven-development` and `superpowers:executing-plans`.

At each STOP, show what you need approved in a few lines and end your turn. Approval of one stage does not cover the next.

## 1. Spec

Use `superpowers:brainstorming`. If an approved spec already covers the feature, point to the section and move on. **STOP for approval** of anything new or changed.

## 2. Design, only if screens are added or changed

Call `ui-designer` with the spec section and the list of screens and states. Look at the screenshots yourself, then show them to Brian. **STOP for approval.** Skip this step if approved mockups already cover it.

## 3. Plan

Use `superpowers:writing-plans`. Split the work into small tasks, backend before frontend, and name the agent for each one. **STOP for approval.** Do not offer that skill's own execution choices.

## 4. Build, one task at a time

Create the branch first (see `ship-pr`). For each task:

1. Call `backend-coder` or `frontend-coder` with the task text, the spec section and the file paths. Agents start with no memory of this chat, so include everything they need.
2. Run `git status`. If the agent changed files outside its area, undo that and tell Brian.
3. Run the checks yourself. Do not rely on the agent's report.
4. Save the diff: `mkdir -p .review && git add -A && git diff --cached > .review/task.diff`
5. Call `code-reviewer` with the task, the spec section and that path.
6. On FAIL, send the findings to the same coder, then review again. Allow at most 2 fix rounds, then **STOP and ask Brian**. If you think a finding is wrong, say why to the reviewer. Do not ignore it.
7. On PASS, commit.
8. Tell Brian in 3 to 5 lines what was built and why, plus one question that checks they understood it. Do not wait for the answer.

## 5. Check the whole feature

Call `tester` with the spec section. Give it file names and exported signatures, not an explanation of how the code works. If screens changed, also call `ui-designer` to compare the running app with the approved mockups. Send problems to the matching coder, with the same review and the same limit of 2 rounds. Review the tester's new tests like any other diff.

## 6. Ship

Use `ship-pr`.
