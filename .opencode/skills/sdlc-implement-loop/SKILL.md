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

**Correct.** Every **blocking** finding goes to the *same* implementer session first, never straight to the developer. The implementer
fixes each one or **Disputes** it with a reason. Run verify and review again; give each reviewer the Disputes that concern its
findings, so it can withdraw the finding or keep it with a reason. A finding that the reviewer withdraws, or that the next round no longer
raises, is resolved. A Dispute is **unresolved** when the reviewer keeps the finding after `correction_cap` rounds, or when a finding
contradicts the plan, the spec, or another finding. Non-blocking findings are listed at validation; they never stop the loop.

**Escalate.** When any Dispute is unresolved, **stop the loop and do not go to validation.** Run it like a grill (`sdlc-grill`) in the
main conversation:
1. One numbered question per unresolved Dispute, at most 5 per round, the ones that change the code or the plan first.
2. For each: the finding (policy or plan line, file:line), the implementer's reasoning, the reviewer's reply, the options, and **your
   recommended answer** with one line of why. Quote both sides; do not summarise them away.
3. Wait for the developer's answers. Do not continue, commit, or pick a side yourself.
4. Record each ruling under Disputes in the step file (who decided, the answer). Send the rulings to the implementer; if a ruling means
   a policy or plan departure, say so in the log so it reaches the commit message. Re-run verify and the affected reviews.
Repeat until no Dispute is unresolved, then continue.

**Log.** Write verify output, findings per round, Disputes and decisions under `## Implementation log` of the step file.
Then, only when nothing is unresolved, go to validation: give the developer the functional checks, the list of files that will be staged (by name), a short explanation
of the code (under 6 lines), and the drafted commit message. Wait for "approve" or changes. Changes requested go to the implementer
and the loop re-runs verify and the affected reviews.
