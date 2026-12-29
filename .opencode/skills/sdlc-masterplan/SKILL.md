---
name: sdlc-masterplan
description: Turn the approved spec into an ordered list of one-commit steps in master-plan.md.
---
1. Read the approved `spec.md`, `design.md`, `.sdlc/templates/master-plan.md`.
2. Write `master-plan.md`: front matter (`kind: story`, `branch`, `story_id`, `epic`, `epic_step`, optional `skip`), a summary,
   goals, and 3 to 8 ordered steps. Each step: name, requirements covered, what changes, how it is verified (a command or an
   observable result), a ☐ mark (the legend `☐ not planned · 📝 plan approved · ✅ done` goes under `## Steps`), and `[mechanical]` only for config, renames, docs or moving code.
3. Order for a **walking skeleton**: the first step should be thin but end to end; later steps add width. Tests belong inside each step.
   Every requirement must be covered by at least one step.
4. Show it and ask for approval; on approval write `Approved: <date>` and set Status to approved.
