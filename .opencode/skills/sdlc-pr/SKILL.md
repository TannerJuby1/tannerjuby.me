---
name: sdlc-pr
description: Draft the short PR description from the intent, the plan and the commits, ending with a generated commit log.
---
1. Read `intent.md`, `master-plan.md`, each step's functional checks, and `git log --reverse <base_branch>..HEAD`.
2. Fill `.sdlc/templates/pr.md`. The top part fits on one screen (about 40 lines): Intent (2 to 4 sentences), Release note (plain words, or NONE; omit if `pr.release_note: false`),
   Major changes (4 to 8 bullets by theme, drawn from commit subjects, not per file), Functional testing (ordered walkthrough from the steps' checks and the spec's criteria),
   Notes (deviations, **every skip from config or the story**, accepted risks). No file lists, no tool output. Title from the intent, StoryId appended if set.
3. Unless `pr.commit_log: none`, append the commit log **pasted from git**, not written by you:
   `git log --reverse --format=%B <base_branch>..HEAD`, commits separated by `---`, under the marker line. If it passes 60,000 characters use each commit's subject plus its summary sentence.
4. Write it to `docs/plans/<slug>/pr.md`. Running again refreshes the log section.
