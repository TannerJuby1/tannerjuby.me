# Recon: WEB-12 (facts only)

## Notion layer
- `lib/notion/properties.ts`: `mapRecipe` 127-147; helpers `text` 24, `tags` 30, `url` 37, `select` 64, `number` 70. Missing or wrong-type properties read as empty.
- `lib/notion/types.ts:11-31` `Recipe`. `lib/notion/queries.ts:57-78` `fetchRecipes`; `readPages` 34-52 requests only properties that exist in the data source schema, so a new column goes in the wanted list (61-75).
- Tests: `lib/notion/properties.test.ts` (full-object deepEqual 57-73), `queries.test.ts` (`filter_properties` 61-120). `package.json:20` `test:unit` lists suites explicitly.
- `lib/notion/data.ts`: getters tagged `notion`/`notion-recipes`; `getRecipes` 47, `getIngredients` 97, `getRecipeLines` 103; hourly. Webhook `app/api/revalidate/notion/route.ts`, `lib/notion/webhook.ts`.
- Covers: `lib/notion/media.ts` `coverPath` 53 (`/media/page/<id>/<sig>`), `coverSrc` 58, `resolvePageCover` 120-155; `media-response.ts` allow-lists Notion hosts, 20 MiB cap, 10 s timeout.

## Cookbook index
- `app/(site)/cookbook/page.tsx` (server; `revalidate = 3600`, `maxDuration = 60`; `buildRecipeCards`).
- `components/modules/cookbook/CookbookIndex/CookbookIndex.tsx` (client): filters from URL `readFilters` 57; Tags `MultiSelect` 114-124; type chips 126-138; clear-filters row 139-152; empty state 155-163.
- `lib/cookbook/cookbook.ts`: `CookbookFilters = { q, types, tags }` 8; `filterRecipes` 83; `readFilters` 108; `writeFilters` 120; `recipeTypes` 14-25. `lib/filters/url-filters.ts`: `tagCounts`, `pickKnown`, `readQuery`. `lib/cookbook/cards.ts`: `RecipeCardData` 5-18 (no author), `buildRecipeCards` 24-51.
- Tests: `lib/cookbook/cookbook.test.ts`, `cards.test.ts`, `RecipeCard.test.tsx`.

## Recipe page and card
- `app/(site)/cookbook/[slug]/page.tsx` passes the recipe to `RecipePage` (83-94, no author). `RecipePage.tsx`: type 21-33, `PageHeader` subtitle 70-84, chips 85-110, facts Group 48-61. `RecipeCard.tsx`: meta line 38-42, chips 43-56.
- "Inspiration" and "Mama Juby": no runtime code reads them; only docs, test fixtures (`RecipeCard.test.tsx:73,81`) and the add-recipe skill (46, 49).

## Recipe display data
- `lib/recipes/ingredients.ts` `linesForRecipe` 23, `groupLines` 39; `display.ts` `toScalableSections` 68, `renderLine` 96, `formatMinutes` 137; `scale.ts` (not read).

## Routes and PDF
- `app/feed/route.ts` GET from cached getters, `revalidate = 3600`. `app/media/page/[id]/[sig]/route.ts` is the cover route. Neither sets `runtime`.
- Next.js docs in `node_modules/next/dist/docs/01-app/`: route handlers not cached by default; GET may opt in with `revalidate`/`force-static`; `runtime` defaults to nodejs.
- No PDF library installed (`pdf-lib`, `pdfkit`, `jspdf`, `@react-pdf/renderer` absent). Present: `sharp` 0.35.4, `fontkit` (devDep). Site font is the system stack; no `@font-face`.

## Vercel Hobby (https://vercel.com/docs/functions/limitations, fetched 2026-12-30)
- Duration 300 s default and maximum; memory 2 GB / 1 vCPU; bundle 250 MB uncompressed.
- Response body 4.5 MB, except streamed responses (not subject to the limit).
- Images fetched inside the function count toward duration and memory; fonts count toward bundle size.

## add-recipe skill (`.opencode/skills/add-recipe/SKILL.md`) and command
- Rules 12-21 (propose first, rows unpublished, writes through the owner's Notion connector, no covers); steps 1-8 at 25-96 (read source incl. `pdftoppm -r 100` for scans; schema and duplicates; build table; ingredient lines; catalog match; propose; write in batches of 20 relations; verify).
- Original Author is already named in the skill (line 49: Tracie Juby for Mama Juby, owner Tanner Juby); line 36 offers to add the property if missing. Batch mode exists only as prose (lines 8, 81).
- Data sources: Recipes `444ce5cd-6740-819b-8b9a-000b07034e67`, Ingredients `…8174-8202-000b5f9fdaf0`, Recipe Ingredients `…814b-9627-000b01644a40` (`site.config.ts:19-23`).
- Constraints (`docs/plans/redesign/discovery/cms-architecture.md`): optional columns read only if present; slugs must keep URLs; CMS private, site token read-only.

## Notion task page (WEB-12)
- Status "Not started", Type Feature, Plan empty. Page contains the four requirements used for the intent.
