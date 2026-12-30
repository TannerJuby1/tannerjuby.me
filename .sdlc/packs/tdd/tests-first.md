---
name: tests-first
applies_when: any behavior change; not for docs-only or pure-config steps
class: should
wins_over: [ponytail-one-check]
---
Red, green, refactor: write the test, run it and see it fail for the right reason, write the smallest code that passes, run it again, refactor with tests green, then run the broader suite.
**Bad:** implementation first, tests fitted afterwards.
**Good:** the log shows a failing run before the implementation.
**Exceptions:** exploratory spikes that are thrown away.
