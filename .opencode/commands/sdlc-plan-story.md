---
description: Plan a story (intent, survey, design, spec, MasterPlan) with sign-offs; creates the branch and docs folder
agent: sdlc
---
Plan this story: $ARGUMENTS
(The argument is a description, or a path to an existing feature spec to read as the opening input.)

Write **no application code**. Read `.sdlc/config.yaml`, `AGENTS.md` and the rules it points to first. Honor `skip:`. Keep every document under one screen. A **gate** means: show the document, stop, wait for "approve".
If `.sdlc/config.yaml` is missing, tell the developer to run `/sdlc-init` and stop.

0. **Start.** Ask for the StoryId (unless `story_id: never`; "none" is fine) and a short plan name. `<slug>` = plan name with spaces as `-` (StoryId first when set; drop characters git disallows; keep case). If branch or folder `<slug>` exists, ask whether to resume or rename.
   Run preflight (`git status`): list unrelated changed files and never stage them. Create branch `<slug>` from `base_branch`, switch to it, create `<docs_dir>/<slug>/`. Create `master-plan.md` front matter later, in step 5.
1. **Intent** (`intent.md`, template `.sdlc/templates/intent.md`): load the `sdlc-grill` skill and run the intent grill. **Gate.**
2. **Survey** (`recon.md`): unless `recon` is skipped, start `sdlc-recon` with the intent and what to look for. Facts only. If skipped, note "Skipped by config: recon".
3. **Design** (`design.md`): the `sdlc-grill` design grill (with spec-critic unless skipped).
4. **Spec** (`spec.md`): load `sdlc-spec`. It adds the risk profile. **Gate** on design and spec together.
5. **MasterPlan** (`master-plan.md`): load `sdlc-masterplan`. **Gate.**
6. With the developer's OK, commit the planning documents on branch `<slug>` (stage by name, message `Plan: <slug>`). Say next: `/sdlc-implement-step 1`.
Record every skip in the documents so a fresh session does not offer it again.
