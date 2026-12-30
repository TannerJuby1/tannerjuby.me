---
name: validate-at-boundaries
applies_when: code that accepts input from users, files, other services or the network
class: must
---
Validate and constrain input where it enters the system (types, ranges, lengths, allowed values). Use parameterized queries only; never build SQL, shell commands or HTML from raw input.
**Bad:** `f"SELECT * FROM users WHERE name = '{name}'"`
**Good:** a bound parameter and a typed request model.
