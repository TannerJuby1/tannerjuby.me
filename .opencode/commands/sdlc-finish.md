---
description: Check the whole story together and draft a short PR description
agent: sdlc
---
Close out the current story. Arguments (ignored): $ARGUMENTS

0. **Catch up.** If `base_branch` has moved ahead, offer one rebase (needs the developer's approval; OpenCode asks too). Never rebase on your own. Verify the working tree is clean of unrelated files.
1. **Integration verify** (unless `integration_verify` is skipped): start `sdlc-verifier` with the full `commands` set (`lint`, `typecheck`, `test_all`); show the real output. A FAIL stops here.
2. **Plan audit** (unless `plan_audit` is skipped): start `sdlc-plan-auditor` with the docs folder; show its table and gaps. Fix gaps by going back to the right step with the developer, not silently.
3. **Docs** (only if `feature_docs` is `always`, or `ask` and the developer says yes): write Implementation.md and TestCases.md in the docs folder.
4. **PR draft:** load `sdlc-pr` and write `pr.md`. **Gate (final sign-off).**
5. If the developer asks to push: run `git push -u origin <slug>` then `gh pr create --draft` (if `pr.draft`) with `pr.md` as the body, title from `pr.md`. OpenCode will ask for permission each time. Do not push or open a PR unless asked.
6. **Wrap up:** set Status: complete in `master-plan.md` (commit with the developer's OK); list candidate policies or rules this story suggests, as ideas only.
