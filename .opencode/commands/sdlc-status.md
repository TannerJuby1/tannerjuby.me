---
description: Where am I, what's next, what is skipped
agent: sdlc
---
Report where this project is, in under 12 lines. Arguments (optional story slug): $ARGUMENTS

1. If `.sdlc/VERSION` or `.sdlc/config.yaml` is missing, say to run the installer or `/sdlc-init` and stop.
2. Find the story: the slug given, else the folder in `docs_dir` whose `master-plan.md` front matter `branch:` equals the current git branch, else the newest folder. If none, say "no story; run /sdlc-plan-story".
3. Say: story and branch (and whether you are on it), which documents exist and are approved (`Approved:` lines), steps by mark (☐ not planned, 📝 plan approved, ✅ done) with the next step, skips (config and story), and the next command to run.
4. **Needs re-approval:** report any approved document that has uncommitted changes, or was changed in a later commit than the one that approved it (`git log -- <file>`), or has no `Approved:` line yet exists past its gate. **Ignore edits to `master-plan.md` that only change a step's mark (☐/📝/✅).** **Mark sync:** each step's mark in `master-plan.md` must equal the `Status:` line of its `steps/NN-*.md` (a step with no step file must be ☐); report every mismatch, and any 📝 or ✅ step whose file has no `Approved:` line. Report it, do not fix it.
5. **Health warnings:** `sdlc` agent has no model in `.opencode/opencode.json` (OpenCode would use its default free model); models drifted from the merged config (run /sdlc-models); `.sdlc/VERSION` older than the vendored files; an "always allow" saved permission covering `git commit`, `git push` or `gh pr create`
   (check `opencode api` saved permissions if available; otherwise skip this line and say it was not checked).
6. Read-only: change nothing.
