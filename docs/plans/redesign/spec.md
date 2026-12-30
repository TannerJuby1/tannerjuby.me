# Spec: redesign

## Problem
The site looks like an unmodified fork, its home page is the owner's public Notion page, the cookbook cannot be searched, filtered, scaled or used hands-free, recipe ingredients are free text, and edits show only after a double refresh. Notion is read through an unofficial API with no way to query databases.

## Solution
Redesign the site (Topo Dark) on Next.js, driven by a private, structured Notion CMS read through the official API at revalidation time, with webhook-driven freshness, cookbook search and filters, ingredient scaling and a cook mode.

## Requirements
### R1. Approved look
- Given the approved Topo Dark design, when any page renders, then it uses the moss-green Topo Dark theme and a light option, starting in whichever the visitor's system prefers (a stored choice wins), nav Resume / Portfolio / Cookbook, and no photo-library section.
### R2. Home page from Notion
- Given Site Settings (headline, subheadline, location, currently, avatar, hero images) and Featured checkboxes, when the owner edits them, then the home page shows them; one hero image is static, two or more loop as a slideshow that pauses on hover or focus and honors reduced motion.
### R3. Notion is the CMS
- Given a new published row in Recipes or Portfolio Items, when the site revalidates, then a page exists at its slug with no code change; given `Published` is off, then it does not.
### R4. URL parity
- Given the 63 paths served before the redesign, when the new site is deployed, then each resolves with the same content or redirects; metadata, sitemap and feed use `tannerjuby.me`; the sitemap is built from the databases.
### R5. Official API, no per-visit reads, free tier
- Given any page view, then no Notion request is made; reads happen at build or revalidation with the pinned version and a read-only token; usage stays inside the Free-plan limits.
### R6. Freshness
- Given an edit in Notion, when its webhook arrives (or the manual route is called), then the next visit shows it without a redeploy; with no event it shows within one hour.
### R7. Portfolio
- Given Portfolio Items, when a visitor opens the index, then they can search and filter by type and tag; a project page renders its Notion body and shows an "Open project" button when `Project URL` is set.
### R8. Cookbook index
- Given 46 recipes, when a visitor types a search or picks tags, then results update instantly and the state is in the URL (`?q=pasta&tag=Dinner`) so back/forward and sharing work.
### R9. Recipe page
- Given a recipe, then ingredients come from its Recipe Ingredients rows, grouped by `Group`, with alternatives shown as "or", to-taste lines unscaled, and servings, total time and source shown when present; the instructions come from the page body.
### R10. Scaling
- Given a recipe, when the visitor picks 1x, 1.5x, 2x or 3x, then every scaling line's quantity and grams update using kitchen fractions and clean unit conversion (16 tbsp = 1 cup; 9 tbsp stays), counts pluralize ("2 large eggs"), weight-scaled lines show grams, and 1x equals the recipe as written.
### R11. Cook mode
- Given a recipe page, when the visitor turns cook mode on, then the screen stays awake (Screen Wake Lock) with a visible indicator, the lock is re-acquired when the tab becomes visible again, and unsupported browsers see a clear message.
### R12. Resume
- Given Resume Entries, Skill Groups and Site Settings, then the resume page shows the same content as before in the new layout, a PDF link, and the phone number only when set.
### R13. Structure for later features
- Given the content model, then "recipes I can make from a list of ingredients" and "shopping list for a recipe, grouped by category" can be answered from the data without a schema change; an ingredient family (Unsalted butter under Butter) matches by parent.
### R14. Privacy
- Given any image the site serves, then it has no EXIF or GPS data; no photo of the owner's child is published without explicit approval; the CMS is never shared to the web; the token is server-only.
### R15. Retire the legacy path
- Given cutover has passed its audit, then react-notion-x, the unofficial client and the old public Notion tree are removed and the migration scripts and `Legacy ID` columns are deleted.
### R16. Site parity
- Given the existing site, then robots, RSS, social images, analytics, 404, dark/light and accessible navigation (keyboard, focus, contrast) are present or better.

## Decisions
See `design.md`. The reasoning and evidence are in `discovery/` (index: `discovery/README.md`): notion-api-and-cost (R5), caching-and-delivery (R5, R6), cms-architecture (R3, R4), content-model-ingredients (R9, R10, R13), migration-playbook, code-architecture, design-direction (R1, R2), privacy-and-security (R14), open-questions.

## Latitude
Component structure, CSS module layout, animation easing and exact spacing; file and function names; which block types the renderer handles first as long as every type in use renders; the order of steps inside a phase.

## Testing decisions
- Pure logic (slugs, mappers, joins, scaling, filters, webhook signature check) gets `node:test` unit tests with real-shaped fixtures; only the Notion API is mocked.
- Components get a Vitest and Testing Library test in their own folder, rendered inside `MantineProvider`; they assert what a user sees and does.
- Pages are verified in a browser: desktop and mobile, light and dark, keyboard, hydration and console clean.
- Parity: a script requests every path in `docs/baseline/paths.txt` plus the four unlisted live paths against a preview.
- Data audits run through the site's own read path after any Notion change (counts, relations, slugs).
- Wake lock and webhooks are checked on a real device and a preview deployment; a browser cannot prove the screen stays on.

## Out of scope
Hosting personal projects on subdomains (a separate plan), "find a recipe from what I have" and an "add to Reminders" button (the data supports them; separate plans), a metric/imperial switch, comments or accounts, editing content on the site, a newsletter.

## Risk profile
- Packs that apply: core, karpathy, ponytail, tdd, react, security, nextjs, notion, mantine
- Stakes: medium, because it is a public personal site with live URLs and search ranking, handles a Notion token and a webhook endpoint, and publishes personal photos.
- Concerns no policy covers: Notion Free-plan webhook availability is unverified; Notion-hosted image URLs expire in about an hour; Vercel Hobby function limits; the synced Documents folder can create duplicate files.



Approved: 2026-12-29
Amended 2026-12-30 at the developer's request: R1 nav order is now Resume / Portfolio / Cookbook.
