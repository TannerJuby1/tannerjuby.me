---
description: Plan a change using this project's planning rules
agent: plan
subagent: false
---

Start a planning session for: $ARGUMENTS

If no topic was supplied, use the active task from this conversation. If there is no clear active task, ask what the user wants to plan.

Read `AGENTS.md`, `docs/agents/karpathy-guidelines.md`, and `docs/agents/planning.md`. Read other project rules relevant to the task.

Explore the relevant implementation and look for an existing plan before proposing changes. Clarify consequential unknowns, identify acceptance criteria, and produce a plan with a summary, goals and constraints, ordered steps with verification criteria, and a session log. Keep the depth proportionate to the task.

Stay in planning mode: do not implement the changes or run commands that modify application files. Present the plan in the conversation. If a saved plan is requested, use the plan-file location permitted by OpenCode; reference any existing repository plan and describe proposed amendments if it cannot be edited in this mode.

End with unresolved questions, if any, and the first implementation step. Wait for the user to switch to Build before implementing.
