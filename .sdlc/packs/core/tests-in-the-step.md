---
name: tests-in-the-step
applies_when: any step that adds or changes behavior; not for docs-only or pure-config steps
class: must
---
Tests for a behavior are written and committed in the same step as the behavior. There is no separate "add tests" step.
**Bad:** a step that adds an endpoint and defers its tests to step 7.
**Good:** the step's commit contains the endpoint and the tests that prove it.
**Exceptions:** docs-only steps, and config steps whose check is the tool's own validation (say which).
