---
name: minimum-code
applies_when: any new code
class: should
---
No unrequested abstractions, no new dependency if avoidable, no boilerplate nobody asked for. Deletion over addition; fewest files. Mark a deliberate corner-cut with a `ponytail:` comment naming its ceiling and upgrade path.
**Not lazy about:** understanding the problem, input validation at trust boundaries, data-loss error handling, security, accessibility, anything explicitly requested.
