---
name: server-client-boundaries
applies_when: adding a component, a data read or a cache to an App Router app
class: should
paths: ["app/**", "components/**", "lib/**"]
---
Components are Server Components by default. Add `'use client'` only for state, effects, browser APIs or event handlers, and keep it as low in the tree as it can go. Reads, caching and secrets live in server modules; the client receives plain serializable data.
**Bad:** a client component that fetches the data it renders.
**Good:** the server page reads and caches, then passes props to a small client island that adds the interaction.
