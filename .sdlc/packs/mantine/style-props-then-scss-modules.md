---
name: style-props-then-scss-modules
applies_when: styling a component in an app that uses Mantine
class: should
paths: ["**/*.{ts,tsx,scss,css}"]
---
Style in this order, and stop at the first that works:
1. **Mantine style props** (`mt`, `mh`, `px`, `bg`, `c`, `fz`, `fw`, `w`, `maw`, `display`, responsive objects like `{ base: 'xs', md: 'xl' }`) and component props (`gap`, `justify`, `radius`, `size`).
2. **An SCSS module** next to the component (`Component.module.scss`) for what props cannot say: pseudo-classes, pseudo-elements, keyframes, grid templates, complex selectors, nested states. Use theme values through Mantine's CSS variables (`var(--mantine-spacing-md)`), and the preset's mixins and breakpoints, not hard-coded values.
3. **The React `style` prop** only as a last resort, for a value that is truly computed at run time (a measured width, a CSS variable set from data). Say why in a short comment.
No inline `style` for static values, no global CSS for a single component, no `!important`.
**Bad:** `<Box style={{ marginTop: 16, padding: '0 24px' }}>`
**Good:** `<Box mt="md" px="lg">`, or `className={classes.hero}` when it needs a gradient and a `::before`.
**Exceptions:** global tokens and resets for the whole app live in one stylesheet loaded by the layout; legacy pages the project has not migrated yet.
