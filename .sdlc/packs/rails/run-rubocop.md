---
name: run-rubocop
applies_when: Ruby files changed in the step
class: should
paths: ["**/*.rb"]
---
Run RuboCop on every changed Ruby file before finishing and fix what you caused. Set `commands.lint` and `enforced_by: lint` in a project policy to make the verifier do it.
