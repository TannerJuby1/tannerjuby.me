---
name: sdlc-implement-loop
description: Implement, verify, review and correct one approved step, then hand it to the developer for validation.
---
Settings come from `.sdlc/config.yaml`: `commands`, `correction_cap` (default 3), `skip`.

**Implement.** Start `sdlc-implementer` (or `sdlc-implementer-light` if the step is `[mechanical]`). Its prompt contains: the approved step plan, the spec, the
design, the rule text, class and examples of each policy the plan lists, the check commands with `commands.preamble`, and
"never commit or stage". Wait for its report. Keep its session id for corrections.

**Verify.** Start `sdlc-verifier` with the check commands that apply (`lint`, `typecheck`, `test_changed`) and the step's verification
criteria. A FAIL goes back to the implementer as a blocking finding.

**Review** (a round). Start these in parallel and wait for all:
- `sdlc-step-reviewer` unless `step_review` is skipped: step plan, spec, full diff (`git diff` plus new files).
- one `sdlc-policy-reviewer` per pack that applies, unless `policy_review` is skipped: that pack's policies (rule text, class,
  examples, `wins_over`), the curator's note on what to look at first, the diff. Leave out policies that are `enforced_by` a command the verifier passed.
Merge the findings. Say which model reviewed. The reviewers must not be the implementer's model family when the config allows;
if `/sdlc-models` warned they are, say so.

**Correct.** If any finding is **blocking**, send them to the *same* implementer session. It fixes or Disputes each. Run verify and
review again. After `correction_cap` rounds with blocking findings left, or if a finding contradicts the plan or another finding,
stop and put the decision to the developer with both sides quoted.

**Log.** Write verify output, findings per round, Disputes and decisions under `## Implementation log` of the step file.
Then go to validation: give the developer the functional checks, the list of files that will be staged (by name), a short explanation
of the code (under 6 lines), and the drafted commit message. Wait for "approve" or changes. Changes requested go to the implementer
and the loop re-runs verify and the affected reviews.
