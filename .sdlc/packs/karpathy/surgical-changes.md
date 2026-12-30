---
name: surgical-changes
applies_when: editing existing code
class: should
---
Every changed line traces to the step plan. Don't reformat, rename or "improve" neighbouring code. Remove only the orphans your own change created; mention unrelated dead code instead of deleting it.
**Bad:** a feature diff that also reflows a whole file.
**Good:** only the lines the step needs.
