# Discovery: Decision log (the conversation, in order)
Date: 2026-12-28      Status: active

Every decision and direction from the planning and build conversation, in the order it happened, with who made it. Detail lives in the topical notes. A line marked (reversed) was later changed.

## Question
What was decided, when, by whom, and was anything reversed?

## Evidence
The conversation itself, the commits `99ba235` to `e4633b5` on `redesign/v2`, and the files in this folder.

## Decision (log)
1. Work on a new branch; the "uncommitted work" was one unpushed `main` commit with agent docs. (owner asked; agent found) [recon.md]
2. Goals: new brand, Notion stays the CMS, latest Notion API features (search and filters), cook mode, ingredient scaling. Guardrail: do not remove the Notion connection; approve mockups before building. (owner)
3. Home page becomes its own design reading structured content from Notion. (owner) [design.md]
4. Official API with react-notion-x retired as soon as possible. (owner, over my "hybrid" recommendation) [notion-api-and-cost.md]
5. Cost: no paid plan needed; read at revalidation, not per visit. (agent evidence, owner accepted) [notion-api-and-cost.md]
6. Content delivery by webhook with tagged revalidation; current "double refresh" is Vercel ISR; Vercel is GitHub-connected; Notion is Free with guests; domain is `tannerjuby.me`. (owner facts, agent design) [caching-and-delivery.md]
7. Design inputs: minimal, playful, warm; dark-first; avatar and hero from the owner's photos; cookbook as a warmer variant; cook mode is wake lock plus indicator only. (owner) [design-direction.md]
8. Photos: strip GPS, use all as inspiration, keep the owner's child out of published photos. (owner, agent safeguard) [privacy-and-security.md]
9. Notion writes via the owner's connector (sign-in), not a model switch; the site gets its own read-only connection. (agent clarification) [notion-api-and-cost.md]
10. Mockups: Topo Dark with the Pastel Earth moss background, no photo library, nav Portfolio/Cookbook/Resume, add a resume section, headline "Adventure enthusiast". (owner) [design-direction.md]
11. Avatar and hero approved; hero may be a looping slideshow; both editable in Notion. (owner) [design-direction.md]
12. Token: one read-only connection for local and production, set as `NOTION_TOKEN` in Vercel (Production, Preview, Development); the PAT stays out of production. (owner) [notion-api-and-cost.md]
13. Expand/contract instead of moving the live tree; restructure the CMS for the new architecture instead of conforming to old content. (owner) [cms-architecture.md]
14. Structure ingredients: shared Ingredients database; Recipes; relation rows hold quantity; total time field only. (owner, after agent measured 92% parseable) [content-model-ingredients.md]
15. Ingredients as a true many-to-many: global catalog plus join; keep variants separate (then reversed in 20); categories; salt-and-pepper split; sourdough discard merged. (owner, after challenging the first join design) [content-model-ingredients.md]
16. Databases as full-page, grouped under Cookbook, Portfolio, Resume sections; Featured as a checkbox, no database. (owner) [cms-architecture.md]
17. Rename the CMS page "Personal Website CMS". (owner)
18. Merge Table salt into Salt. (owner)
19. Bouillon is an implied alternative to broth. (owner)
20. (reverses 15's variant rule) Fold texture/grade/colour/form variants into the base ingredient and keep the kind on the line: salt, sugar, brown sugar, bell pepper, onion, corn syrup, yeast; keep different products separate. (owner; agent applied the rule) [content-model-ingredients.md]
21. Margarine and shortening stay separate. (owner after agent explained)
22. Scaling as pure arithmetic; weight-scaled lines get a `Measure` field; thirds of a tablespoon not shown; ice water is a variant. (agent, found by reading output)
23. Process: no commits without the owner's review; the owner drafts the PR commit by commit; vertical slices of visible work next. (owner)
24. Adopt basic-sdlc instead of lite-sdd; add the relevant packs; add project context; whenever a rule or skill is added to a project it also goes to basic-sdlc; write this plan retrospectively with discovery notes; consider a skill from the discovery sessions. (owner) [sdlc-adoption.md]

## Consequences
The plan documents mirror these decisions. The open items were cleared at the cutover on 2026-12-30; the file that listed them is in git history before the step 18 commit.

## Open questions
None. The open items were cleared at the cutover on 2026-12-30 (in git history before the step 18 commit).

## Links
- design.md, spec.md, master-plan.md; steps/01 to 05.
