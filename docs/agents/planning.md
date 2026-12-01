# Planning

Adapted from `rules/general/planning/planning.mdc` in the shared AI library. Use for requested plans, substantial features, and multi-session changes. Small, straightforward edits can use a short in-chat plan.

## Plan structure

For durable plans, use `docs/plans/<topic>.md` unless an existing plan already owns the work.

In OpenCode's Plan mode, use its permitted plan-file location when saving; normal repository files may be read-only. Reference existing repository plans and propose amendments in the conversation when edits are restricted. Once in Build mode, an approved plan can be saved or incorporated into `docs/plans/` when requested.

1. **Summary:** what is changing and why, in one to three sentences.
2. **Goals and constraints:** observable acceptance criteria and project constraints.
3. **Steps:** ordered, coherent changes that can each be completed and verified. Record status and the verification required for each.
4. **Session log:** completed work, discoveries, blockers, and amendments with their rationale.

## Required behavior

- Search for an active plan first; amend it rather than creating a competing plan.
- Read analogous implementations before proposing architecture or new dependencies.
- Size steps around meaningful outcomes, not individual edits or an entire feature.
- Include necessary regression tests in the implementation step they verify. Do not defer required tests to a later cleanup phase.
- Choose checks using [Testing](testing.md): visual changes may need browser verification, while record-map transformations need behavior assertions.
- Account for affected Notion data, URL mapping, caching, rendering, and metadata where relevant.
- Update the plan as discoveries change scope or order. A step is complete only after its required checks pass; record blocked verification explicitly.
- Prefer inline sub-steps. If a separate sub-plan is genuinely needed, link it to its parent in both directions.
- Update existing user or developer documentation when behavior or setup changes; add a dedicated document only when it provides durable value.
