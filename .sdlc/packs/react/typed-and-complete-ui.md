---
name: typed-and-complete-ui
applies_when: React components and hooks that show server data
class: should
paths: ["**/*.{ts,tsx}"]
---
No `any` and no casts that hide errors; API shapes come from generated or shared types, not hand copies. Every data view handles loading, empty and error states. Test what the user sees and does, mocking only the network.
**Bad:** `const data = (await res.json()) as any`
**Good:** a typed client call and three rendered states.
