# Karpathy behavioral guidelines

Adapted from `rules/general/coding/karpathy-guidelines.mdc` in the shared AI library. Applies to writing, reviewing, and refactoring code; scale the process to the task.

## Think before coding

- Read the relevant code and project instructions before choosing an approach.
- State consequential assumptions and tradeoffs. Ask when ambiguity changes the intended behavior; proceed on reasonable assumptions for minor details.
- Prefer a simpler solution when it meets the requirements. Explain substantive deviations from existing patterns.

## Simplicity first

- Implement only the requested behavior.
- Avoid speculative features, configuration, dependencies, and single-use abstractions.
- Handle realistic failures at the relevant boundary rather than adding defensive code for impossible states.
- If the implementation is harder to explain than the requirement, look for a smaller solution.

## Surgical changes

- Keep every changed line connected to the task. Match surrounding style.
- Avoid unrelated refactors, formatting churn, and cleanup of pre-existing dead code.
- Remove imports, variables, and helpers made unused by your own changes.
- Preserve existing user work. Investigate unfamiliar changes before editing or reverting them.

## Goal-driven execution

- Define observable success before implementing.
- For multi-step work, give each step a verification criterion.
- For meaningful bugs, reproduce the failure and verify the same scenario after the fix.
- Use the project's testing rule to choose proportionate checks; do not create tests that merely mirror implementation.
- Report what was verified and any blockers. Do not describe unrun checks as passing.
