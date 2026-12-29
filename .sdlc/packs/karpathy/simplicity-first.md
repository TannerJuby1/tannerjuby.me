---
name: simplicity-first
applies_when: any new code
class: should
---
The minimum code that solves the problem. No features beyond the step plan, no abstraction for a single use, no configurability nobody asked for, no handling of impossible cases.
**Bad:** a strategy-pattern factory for one caller.
**Good:** a plain function.
**Exceptions:** an abstraction the spec or step plan names.
