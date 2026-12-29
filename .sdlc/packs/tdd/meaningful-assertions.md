---
name: meaningful-assertions
applies_when: writing or changing tests
class: must
wins_over: [ponytail-one-check]
---
A good test would fail if the behavior broke. Assert observable results (response bodies, rendered output, database effects, thrown errors), mock only true boundaries (network, time, randomness, browser APIs), cover empty, invalid and error cases, and never weaken a test just to make new code pass.
**Bad:** asserting a mock was called; snapshot-only tests; deleting an assertion that fails.
**Good:** asserting the full response body and the stored row.
