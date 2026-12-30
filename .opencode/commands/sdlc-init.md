---
description: One-time setup in a project: config, starter rules, models, check commands
agent: sdlc
---
Set up basic-sdlc in this project. Arguments (optional): $ARGUMENTS

Stop and report if `.sdlc/VERSION` is missing (the installer was not run). Do not touch `opencode.json`, `AGENTS.md` or code.

1. **Detect the stack** from `package.json`, `pyproject.toml`, `Gemfile`, `go.mod`, a Makefile, and `AGENTS.md`. Say what you found.
2. **Packs checklist.** Read each `.sdlc/packs/*/PACK.md` and show: `core` (always on), and each other pack with its one-line summary. Pre-check `karpathy`, `ponytail`, `tdd`;
   suggest the stack packs the detection supports (`react`, `nextjs` when package.json shows next, `notion` when it shows @notionhq/client, `rails`, `fastapi`); offer `security`. If both `ponytail` and `tdd` are chosen, say: "ponytail's one-check clashes with tdd; tdd wins on tests
   (its policies carry `wins_over`)". Note that planning, feature docs and the commit format are built in. Wait for the developer's picks.
3. **Models.** Run `opencode models`. Show what is available. Propose the `models:` block of `.sdlc/templates/config.yaml`; for reviewers (`spec_critic`, `step_reviewer`, `policy_reviewer`) and `curator`, `plan_auditor`
   prefer a model from a *different family* than the implementer if one is listed (mid-tier for reviewers, a light one for curator and auditor). Never invent an id. Ask the developer to confirm or change.
4. **Check commands.** Find lint, typecheck, test_changed, test_all and any `preamble` from `AGENTS.md`, package scripts, Makefile, pyproject. Show them and ask to confirm. Also ask the base branch (default: the current default branch).
5. **Write** `.sdlc/config.yaml` from the template with the answers (keep its comments), and create `.sdlc/policies/` if missing. Confirm `.sdlc/config.local.yaml` is gitignored.
6. **Apply models:** do exactly what `/sdlc-models` does (load the `sdlc-*` model mapping steps below).
7. Show every file written. Do not commit.

Model application (same as /sdlc-models): merge `models:` from `.sdlc/config.yaml` and `.sdlc/config.local.yaml` (local wins); check each id against `opencode models`: an unknown id is refused naming the line;
a real model whose provider is not logged in falls back to `default`, then `main`, with a warning naming the role. Write only `agent.sdlc.model` (role `main`) and `agent.sdlc-<name>.model` entries
(`recon`, `spec-critic`, `curator`, `implementer`, `implementer-light`, `verifier`, `step-reviewer`, `policy-reviewer`, `plan-auditor`) into `.opencode/opencode.json` (create it if absent; if the project commits that file, use
`~/.config/opencode/opencode.json` instead), leaving other keys alone. Show the diff, then run `opencode reload`. Warn if a reviewer ends on the implementer's family.
