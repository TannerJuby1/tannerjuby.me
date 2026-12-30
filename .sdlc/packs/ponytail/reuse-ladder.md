---
name: reuse-ladder
applies_when: before writing any new code
class: should
---
Stop at the first rung that holds: (1) is it needed at all? (2) does it already exist in this codebase? (3) does the standard library do it? (4) does a platform feature? (5) does an installed dependency? (6) can it be one line? (7) only then write the minimum. Understand the problem and trace the real flow before climbing.
**Bad:** a hand-written debounce next to an installed lodash.
**Good:** import the installed one.
