---
name: sdlc-commit
description: Make the one commit for an approved step, with the detailed message.
---
Only after the developer approved the step at validation.
1. Mark the step ✅ (from 📝) in both the step file's `Status:` line and `master-plan.md` and finish the step's `## Implementation log` in the same commit.
2. Fill `.sdlc/templates/commit.md`. Subject: `commit_prefix` (default `Step {n}`; `Step {epic_step}.{n}` when `epic_step` is set) + what was built.
   Leave out empty sections. **Verification lists the verifier's actual commands and results, never a claim.** Deviations lists plan departures,
   accepted Disputes, policy exceptions, review fixes and deferred items. Also note skipped steps.
3. Stage **by name**: the files the implementer changed, the step file and `master-plan.md`. Never `git add -A` or `.`. Files listed as "not mine" are never staged. If the developer
   changed files during validation, show them and ask whether they belong to the step.
4. Run the commit. OpenCode will ask for permission; remind the developer to answer "once". If it is refused, stop and report.
5. Show `git log -1 --stat`.
