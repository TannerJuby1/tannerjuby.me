# Discovery: Open questions and parked ideas
Date: 2026-12-28      Status: active

## Question
What is undecided, unverified or deliberately parked?

## Evidence / items
**Unverified**
- Notion webhooks on the Free plan (needs a deployed URL and the connection). Plan step 12.
- Whether a published Notion page stays public after a move (not tested, so the old tree was never moved).
- Whether Databricks Apps (the owner's planned FastAPI and React project) can be opened publicly by visitors.

**Parked features (the data supports them)**
- "Find a recipe from what I have": a page that filters recipes by ingredients on hand. Matching walks `Type of` families so unsalted butter satisfies butter.
- "Add to Reminders": a button that turns a recipe's scaled lines, grouped by ingredient category, into a reminders list. The integration approach (web share, a shortcut URL, or a downloadable list) is not researched.
- A metric/imperial switch.
- Cookbook presets from Notion views (Sourdough, Dinners, Desserts, Mama Juby).

**Stretch: host personal projects on subdomains** (`<project>.tannerjuby.me`, linked from the portfolio via `Project URL`). Likely: a Vercel project per frontend with a CNAME; a host such as Fly, Render or Railway for FastAPI; verify Databricks Apps access. Separate plan.

**Small decisions left**
- Which more variants to fold: light/dark soy sauce, Greek yogurt, olive/canola/vegetable oil, salted/unsalted butter.
- Zest/juice display; backfill Servings and Yield on recipes.
- Slideshow interval as a Notion property or a constant.
- Whether to redirect `tannerjuby.com` (it does not resolve today).
- Whether the phone number stays public.
- Build a metadata check for `public/` images.

## Options considered
n/a (index of open items).

## Decision
None yet; each item is owned by the step or plan named above.

## Consequences
Items marked "Frontier" in `design.md` block the steps that mention them.

## Open questions
All of the above.

## Links
- design.md Frontier; spec "Out of scope".
