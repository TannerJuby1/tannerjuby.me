# Discovery notes: redesign

Decisions that needed real investigation, with the evidence and the options behind them. `design.md` and `spec.md` point here. Written to the `sdlc-discovery` template (`.sdlc/templates/discovery.md`).

| Note | Decision in one line | Status | Referenced by |
|---|---|---|---|
| [notion-api-and-cost.md](notion-api-and-cost.md) | Official API only, pinned version, read-only connection; free tiers are enough | active | design 1, 2; spec R5 |
| [caching-and-delivery.md](caching-and-delivery.md) | Tagged cache refreshed by signed webhook with `expire: 0`, 1 h fallback, manual route | active | design 3; spec R5, R6; step 13 |
| [cms-architecture.md](cms-architecture.md) | Private "Personal Website CMS", full-page databases under section pages, expand then contract | active | design 4, 7; spec R3 |
| [content-model-ingredients.md](content-model-ingredients.md) | Ingredients catalog joined to recipes by rows that hold quantity; variants on the line | active | design 5, 6; spec R9, R10, R13 |
| [migration-playbook.md](migration-playbook.md) | Reader, tested transformer, idempotent writer; audit through the read path; what went wrong | active | steps 4, 14 |
| [code-architecture.md](code-architecture.md) | Pure functions at the core, a thin cached server edge, throwaway migration scripts | active | design 1, 6 |
| [design-direction.md](design-direction.md) | Topo Dark on a moss background; hero slideshow; Notion-editable images | active | design 8, 9; spec R1, R2 |
| [privacy-and-security.md](privacy-and-security.md) | Strip metadata, no child photos, private CMS, server-only token | active | spec R14 |
| [sdlc-adoption.md](sdlc-adoption.md) | basic-sdlc replaces lite-sdd; new `nextjs` and `notion` packs; discovery skill | active | design 11 |
| [component-library.md](component-library.md) | Mantine, style props then SCSS modules, one folder per component, Vitest for component tests | active | design 12; spec Testing decisions; steps 6, 7 |
| [open-questions.md](open-questions.md) | Unverified items, parked features, small decisions | active | design Frontier |
| [decision-log.md](decision-log.md) | The whole conversation as an ordered list of decisions | active | master-plan session log |

Add a note with the `sdlc-discovery` skill; keep this table current.
