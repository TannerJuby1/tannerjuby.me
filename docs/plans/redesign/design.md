# Design: redesign

Each decision links to the discovery note that holds its evidence and the options considered.

## Decisions
- **Notion stays the CMS, read only through the official API, pinned to `Notion-Version` 2026-12-01.** The legacy renderer (react-notion-x, unofficial API) is retired, not extended: page bodies get our own block renderer. (discovery/notion-api-and-cost.md, discovery/code-architecture.md)
- **The site's credential is a read-only internal connection ("tannerjuby.me website").** A personal access token is fine for local scripts only: it acts as the owner and cannot receive webhooks. (discovery/notion-api-and-cost.md)
- **Notion is read at build and revalidation time, never per visit.** Reads are tagged; a signed Notion webhook calls `revalidateTag(tag, { expire: 0 })` so the next visit is already fresh; a 1 h time fallback and a secret manual route cover a missed event. (discovery/caching-and-delivery.md)
- **The CMS is a private page, "Personal Website CMS", outside the public tree,** with full-page databases grouped under Cookbook, Portfolio and Resume, and Site Settings at the top. Built beside the old tree (expand), switched at cutover, old pages retired afterwards (contract); the live site's pages are never moved or edited meanwhile. (discovery/cms-architecture.md, discovery/migration-playbook.md)
- **Recipes are structured as a many-to-many.** Ingredients (a shared catalog, with `Type of` parents) and Recipes are joined by Recipe Ingredients rows that carry quantity, unit, grams, group, order, note, variant, scales, alternative, measure and the original text. Variants that only describe texture, grade, colour or form fold into the base ingredient and live on the line; different products stay separate. (discovery/content-model-ingredients.md)
- **Scaling is arithmetic over stored numbers** (`lib/recipes/scale.ts`): no text parsing at runtime. Kitchen fractions, clean unit up-conversion, pluralization, weight-scaled lines, to-taste lines unscaled. (discovery/code-architecture.md)
- **Featured is a checkbox** on Recipes and Portfolio Items; there is no Featured database. `Published` hides a page; `Slug` overrides the title-derived slug; `Date added` orders newest first. (discovery/cms-architecture.md)
- **Design: Topo Dark** (dark-first, near-black green `#18211d` background from the Pastel Earth mockup, mint and cyan accents, burnt-orange highlights, contour-line motif, Space Grotesk and JetBrains Mono, expressed as a Mantine theme). Nav: Resume, Portfolio, Cookbook (reordered 2026-12-30). No photo library. Home: hero (slideshow when 2+ images), selected work, cookbook, resume card. Headline "Software engineer. Adventure enthusiast." (discovery/design-direction.md)
- **Avatar and hero images are Notion-editable** (Site Settings files); they are served through the framework image pipeline, which also strips metadata. (discovery/design-direction.md, discovery/privacy-and-security.md)
- **Slugs are unchanged** (explicit `Slug` property, else the title normalized exactly as the old renderer did); a test compares all 58 database titles to the live URLs. Canonical domain is `tannerjuby.me`. (discovery/cms-architecture.md)
- **UI is built on Mantine 9** (owner's choice), under the rules in basic-sdlc's `mantine` pack: Mantine components first and no raw HTML unless unavoidable; style props, then an SCSS module, then the `style` prop; one folder per component (component, test, SCSS module) in three layers (templates, modules, shared). Component tests run on Vitest and Testing Library; pure logic stays on `node:test`. Mantine loads only under the new route group so legacy pages are not restyled. (discovery/component-library.md)
- **Process:** adopt basic-sdlc in place of lite-sdd; shared rules live in basic-sdlc packs (`nextjs`, `notion` added); nothing is committed without the owner's review. (discovery/sdlc-adoption.md)

## Frontier
- Verify that Notion webhooks are available on the Free plan, and set up the subscription (needs a deployed URL). (discovery/caching-and-delivery.md)
- How Notion-hosted images are served without storing expiring signed URLs. (discovery/caching-and-delivery.md)
- Whether cookbook presets (Sourdough, Dinners, Desserts, Mama Juby) come from Notion views on the Recipes database (must be recreated there) or from a code-side list.
- Slideshow timing: a code constant (about 6 s) unless the owner wants a Notion property.
- Re-sync of edits made to the old pages after the first migration (writer is create-only today).
- More variant folds the owner may want: light/dark soy sauce, Greek yogurt, olive/canola/vegetable oil, salted/unsalted butter. (discovery/open-questions.md)

## Agreed
Keep Notion as a private, structured CMS read by a read-only official-API connection at revalidation time, refreshed by webhook so edits show on the next visit. Ship the approved Topo Dark design as vertical slices, each reviewable in a browser. Model recipes as a shared ingredient catalog joined to recipes so scaling, pantry search and shopping lists need no later restructure.


Approved: 2026-12-29
