---
description: Apply the models in .sdlc/config.yaml to OpenCode
agent: sdlc
---
Apply the model configuration. Arguments (ignored): $ARGUMENTS

1. Merge `models:` from `.sdlc/config.yaml` and `.sdlc/config.local.yaml` (local wins). Roles not listed use `default`; `default` falls back to `main`.
2. Run `opencode models`. Check each id: an id no provider lists is **refused**, naming the file and line. A real model whose provider you are not signed in to falls back to `default`, then `main`, with a warning naming the role.
3. Role to agent: `main` is `sdlc`; `recon`, `spec_critic`, `curator`, `implementer`, `implementer_light`, `verifier`, `step_reviewer`, `policy_reviewer`, `plan_auditor` are `sdlc-recon`, `sdlc-spec-critic`, `sdlc-curator`, `sdlc-implementer`, `sdlc-implementer-light`,
   `sdlc-verifier`, `sdlc-step-reviewer`, `sdlc-policy-reviewer`, `sdlc-plan-auditor`.
4. Write only the `agent.<name>.model` entries into `.opencode/opencode.json` (gitignored; create if absent). If that file is tracked by git, write to `~/.config/opencode/opencode.json` instead. Leave every other key alone and show the diff.
5. Run `opencode reload`.
6. Report: the table of agent, model; any fallback warnings; and a warning if a reviewer shares the implementer's model family.
