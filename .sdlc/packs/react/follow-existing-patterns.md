---
name: follow-existing-patterns
applies_when: adding components, hooks, data flows or utilities to a React app
class: should
paths: ["**/*.{ts,tsx}"]
---
Before creating something, find the closest existing implementation and match its file layout, naming, state ownership, data-fetching and error handling. Reuse existing components and hooks. Don't add a state library or HTTP wrapper when one exists.
**Bad:** a second fetch wrapper next to the typed client.
**Good:** use the typed client and the established query pattern.
