# Discovery: CMS architecture in Notion
Date: 2026-12-28      Status: active

## Question
Where should the content live, how should it be organised, and how do we move without breaking the live site?

## Evidence
- The public root page "Tanner Juby" was the site's home and root; Cookbook, Portfolio and Resume were rows of an inline gallery database inside it. The old site crawls the root's children, so anything placed under the root gets a public URL.
- A connection that is shared with a parent page can read all its children; the old public tree did not need to be shared with the new connection.
- Moving a public page under a private parent might unpublish it: not tested, so not done.
- A Notion tool guard refused a `replace_content` that would delete child pages and databases (see migration-playbook.md).

## Options considered
- **Move the old tree under one private page now:** one place to manage, but risks breaking the live site.
- **Build a new private tree beside the old one (expand/contract):** old site unaffected; content is copied and restructured; old pages retired after cutover. More work, no risk to production.
- **Share the old root with the site connection:** works, but keeps the CMS public and tied to the old structure.

## Decision
Expand/contract (owner choice). A new private page **Personal Website CMS** (outside the public tree), shared with the read-only connection:
- Site Settings (database at the top): Name, Headline, Subheadline, Location, Currently, Email, GitHub, LinkedIn, Open to work, Title, Summary, Phone, Resume PDF, Avatar, Hero Images; the page body holds the About text.
- **Cookbook** page: Recipes (Name, Slug, Published, Featured, Overview, Tags, Servings, Yield, Total time (min), Source URL, Original Author, Date added, Legacy ID, relation Ingredient lines), Ingredients (catalog), Recipe Ingredients (join).
- **Portfolio** page: Portfolio Items (Name, Slug, Published, Featured, Type, Tags, Summary, Timeline, Project, Project URL, Date added, Legacy ID).
- **Resume** page: Resume Entries (Role, Kind, Company, Location, Start, End, Role note, Link to portfolio, Order, Published), Skill Groups (Group, Items separated by `;`, Order).
All databases are full-page, not inline. Featured is a checkbox, not a database. Optional columns (`Slug`, `Published`, `Featured`, `Date added`, `Variant`, `Measure`) are read only if the data source has them, so the site tolerates a missing column. Avatar and hero images live in Site Settings (files), editable in Notion.

## Consequences
- Slugs come from `Slug` or the normalized title, exactly as the old renderer did, so all URLs are preserved; a test pins this.
- Old pages stay untouched until the owner retires them after cutover; `Legacy ID` columns support re-runnable migration and are removed in step 16.
- Consolidating "Tanner Juby" under the CMS page is replaced by retiring it after cutover.
- Data source ids are in `site.config.ts`; database ids are not needed by the code.

## Open questions
- Presets for the cookbook index (Sourdough, Dinners, Desserts, Mama Juby): recreate as views on the new Recipes database, or define in code.

## Links
- design.md decisions 4 and 7; spec R3; `site.config.ts`; `lib/notion/properties.ts`; pack `notion` (migrate-content-expand-then-contract, stable-urls).
