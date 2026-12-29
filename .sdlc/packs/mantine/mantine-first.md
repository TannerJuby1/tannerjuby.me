---
name: mantine-first
applies_when: adding or changing UI components, layouts or pages in an app that uses Mantine
class: should
paths: ["**/*.{ts,tsx}"]
---
Build UI from Mantine components, or from project components that are themselves built from Mantine. Reach for `Stack`, `Group`, `Box`, `Text`, `Title`, `Anchor`, `Image` and the rest before anything else. Raw HTML elements (`div`, `span`, `p`, `a`, `button`, `img`) appear only when no Mantine component or `component=` prop can express the element (for example a semantic landmark Mantine has no component for, or a library that needs a bare node). Say why in a short comment where you use one. Render framework links with `component={Link}`, not a wrapper around a raw anchor. Follow the project's theme (`createTheme`) for colors, spacing, radii and fonts instead of inventing values.
**Bad:** `<div className={styles.row}><span>{label}</span></div>`
**Good:** `<Group justify="space-between"><Text>{label}</Text></Group>`
**Exceptions:** third-party output you do not control (a Notion block renderer), and elements Mantine has no counterpart for, with a comment saying so.
