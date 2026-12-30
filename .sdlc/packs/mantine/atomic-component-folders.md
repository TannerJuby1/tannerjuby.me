---
name: atomic-component-folders
applies_when: creating, moving or splitting components in an app that uses Mantine
class: should
paths: ["components/**", "app/**"]
---
Every component has its own folder holding exactly its parts: `Name.tsx`, `Name.test.tsx`, `Name.module.scss` (only if it needs one), and an `index.ts` that exports it. Nothing about a component lives outside its folder except shared test utilities and the theme.
Organize `components/` in three layers, and let imports point only downward (pages and templates may use modules and shared; modules may use shared; shared never imports a module):
- **Pages and templates:** routes in `app/` stay thin (read data, pass props). Reusable page frames and layouts (`SiteShell`, `PageTemplate`) live in `components/templates/`.
- **Modules:** feature areas, one folder each (`components/modules/cookbook/`, `resume/`, `portfolio/`, `home/`), holding that feature's components.
- **Shared:** used by more than one module, in `components/shared/` grouped by kind (`primitives/`, `inputs/`, `table/`, `feedback/`). A component starts in its module and moves to shared when a second module needs it.
**Bad:** `components/Hero.tsx`, `styles/hero.scss` and `__tests__/hero.test.tsx` in three places.
**Good:** `components/modules/home/Hero/{Hero.tsx, Hero.test.tsx, Hero.module.scss, index.ts}`.
**Exceptions:** a component of a few lines used by exactly one parent may sit inside the parent's folder, with its own test.
