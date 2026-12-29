---
name: root-cause-fixes
applies_when: fixing a bug
class: should
---
Fix the cause, not the reported symptom: grep every caller of the function you touch and fix the shared function once.
**Bad:** a guard in the one controller the ticket names while a sibling caller stays broken.
