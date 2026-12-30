---
description: Build one MasterPlan step: plan, build, check, review, you try it, commit
agent: sdlc
---
Implement step $ARGUMENTS of the current story's `master-plan.md`.

**Preflight.** Find the story (the folder whose `branch:` is the current branch; else ask). If `master-plan.md` is not approved, stop and say so. If the previous step is not done, say so and ask.
Run `git status`: not on the story's branch means offer to switch (with approval; never commit elsewhere). List files already changed before the step as "not mine" (never stage or revert them);
if one is a file the step touches, stop and ask: commit it, stash it, or keep it as part of the step. Report how many commits `base_branch` is ahead; warn past 20 or if it touches this step's files.

1. **Step plan.** Look for `steps/NN-*.md` for this step in the story folder.
   - **An approved step plan exists:** skip to 2.
   - **A step plan exists but is not approved:** show it and go to its gate (load `sdlc-step-plan` from item 6).
   - **No step plan exists:** ask the developer: *plan this step first (recommended), or skip planning and build straight away?*
     - **Plan:** load `sdlc-step-plan`. **Gate.**
     - **Skip:** write a minimal `steps/NN-<slug>.md` from the step's entry in `master-plan.md` (its Change and Verify lines,
       requirements, and every enabled pack as the policies; no recon, curator or functional checks), with
       `Skipped by developer: step planning`, the preflight results under `## Implementation log`, and `Approved: <date>`; set `Status: 📝` in the step file and the step's mark in `master-plan.md` to 📝.
       Say in one line that review runs against this thin plan, so it can only catch what the master plan stated.
       Do not ask again for this step.
2. **Build, verify, review, correct, validate:** load `sdlc-implement-loop`. **Gate (the developer validates and approves).**
3. **Commit:** load `sdlc-commit`.
4. Say what the next command is (`/sdlc-implement-step <n+1>` or `/sdlc-finish`).
