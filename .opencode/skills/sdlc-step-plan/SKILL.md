---
name: sdlc-step-plan
description: Plan one MasterPlan step in detail (what changes, which policies, how to verify, what to try by hand).
---
1. Read `master-plan.md`, `spec.md`, `design.md`, `recon.md` and the plans of finished steps.
2. Unless `step_recon` is skipped, start `sdlc-recon` with a focused question about the files this step will touch.
3. Write `steps/NN-<slug>.md` from `.sdlc/templates/step.md` (with `Status: ☐`): what changes (files and behaviors), requirements covered,
   verification commands with expected results, and 3 to 6 **functional checks** the developer can try by hand.
4. Start `sdlc-curator` in diff mode with the step plan (and the paths it names) to list the policies that apply; record
   them in the plan. If `curate` is skipped, list every enabled pack instead.
5. Record preflight results under `## Implementation log` (files not mine).
6. Show the plan and ask for approval; on approval write `Approved: <date>` and set 📝 in both places in the same action: the `Status:` line of the step file and the step's mark in `master-plan.md` (only the mark; nothing else in that file). The two must always match.
