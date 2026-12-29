---
name: ponytail-one-check
applies_when: deciding how much test to leave behind for non-trivial logic
class: consider
---
Non-trivial logic leaves ONE runnable check behind, the smallest thing that fails if the logic breaks (no frameworks, no fixtures). Trivial one-liners need no test.
Note: the `tdd` pack's policies win over this one wherever they conflict.
