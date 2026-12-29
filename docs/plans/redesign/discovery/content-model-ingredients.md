# Discovery: Recipe and ingredient content model
Date: 2026-12-28      Status: active

## Question
How should recipes, ingredients and quantities be stored so scaling works now and later features (find by what I have, shopping lists) need no restructure?

## Evidence
- 46 recipes, 547 ingredient lines (measured on the live pages with the legacy API): 92% start with a parseable quantity, 70% carry a grams value, 12 are ranges, the 43 that do not parse are "to taste / as needed" lines that should not scale.
- Pages are not one recipe each: Italian Pastas holds several recipes; Sourdough Bread has a starter section and a loaf section; 20 recipes use sub-groups (Wet, Dry, Glaze).
- The first migration produced 554 lines (301 distinct item strings); after better parsing 584, then 583 and 582 after owner decisions. Distinct ingredients: 301 strings, 264 after basic cleanup, 224 after merging, 210 after folding variants.
- Reuse is concentrated: Salt is in 34 recipes, all-purpose flour 19, butter 16, egg 16, garlic 13, sourdough discard 12, water 12; 188 of the first 264 names appear in one recipe only.
- Parser failures found by reading real data: `boneless, skinless chicken` read as an ingredient "boneless"; canned goods (`1 can, 14.5 oz, diced tomatoes, undrained`) read "undrained" as the item; fluid ounces, ears, handfuls, sheets and jars were not units; a regex alternation without a group broke "plus ... to" ranges.

## Options considered
- **Parse the text at runtime:** no data change, but fragile and unscalable (guessing which lines scale).
- **A table inside each recipe page:** easy to author; structured per page, but ingredients are not shared and cannot be queried across recipes.
- **A join database with the ingredient as text:** what was built first; it is a one-recipe-to-many-lines table with duplicated names ("butter" 80-odd ways), so nothing can answer "which recipes use butter?".
- **Many-to-many with a shared catalog (chosen):** Ingredients (one row each) and Recipes, related through Recipe Ingredients rows that carry the quantity for that recipe.

## Decision
The owner challenged the join-with-text design ("ingredients as a global table only makes sense as many-to-many where the relationship holds the quantity") and set the goal: a foundation for features like finding recipes by ingredients on hand and adding ingredients to Reminders. Chosen model:
- **Ingredients** catalog: Name, Category (Dairy & eggs, Produce, Meat & fish, Baking & pantry, Spices & seasonings, Sauces & condiments, Other), Aliases, `Type of` / `Variants` self-relation, rollups `Recipes` and `Recipe count`.
- **Recipe Ingredients** (the join): Recipe, Ingredient, Group, Order, Quantity, Quantity max, Unit, Grams, Grams max, Measure, Variant, Note, Scales, Alternative, Raw, Legacy ID.
- **Variants:** a variant that only describes texture, grind, grade, colour or form folds into its base and is stored on the line, reading before the name ("coarse" + Salt, "dark" + Brown sugar, "ice" + Water, "instant or active dry" + Yeast). Different products stay separate and link to a parent (Unsalted butter under Butter; flours; cheeses; oils; vinegars; broths; beans; light and dark soy sauce; Greek yogurt). Owner examples: table and coarse salt are Salt; coarse sugar is Sugar.
- **Alternatives** ("sour cream OR yogurt") are extra rows with `Alternative` on; "broth or bouillon" is one broth line with a note because bouillon with water is implied.
- **To taste / as needed:** `Scales` off, no quantity. **"X plus Y" quantities** (16 lines) scale by weight and keep the original in `Measure` (shown at 1x; grams otherwise). Salt-and-pepper lines become two rows.
- Preparation words stripped from names ("melted", "cold") stay in `Note`; `Raw` keeps the original line.
- Margarine and shortening stay separate (different products). Salted and unsalted butter stay separate.

## Consequences
- Scaling is arithmetic over stored numbers (`lib/recipes/scale.ts`).
- "Find a recipe from what I have" is a query over lines grouped by recipe against chosen ingredients, matching by family through `Type of`; a shopping list is one recipe's scaled lines grouped by `Category`. Neither needs a schema change.
- Adding a recipe means adding rows in Recipe Ingredients and picking each ingredient (creating it inline when new): one more click per line than free text, in exchange for the structure.
- Display a line as the variant, then the lowercased ingredient name, then the note ("1 tsp coarse salt", "2 tbsp dark brown sugar"); proper nouns keep their capital ("Greek yogurt"). Matching "do I have it?" treats a line as satisfied by its base ingredient or any family member.
- Servings and Yield are empty on migrated recipes (the old pages had none); the 1x label needs them.

## Open questions
- More variant folds (light/dark soy sauce, Greek yogurt, olive/canola/vegetable oil, salted/unsalted butter).
- Zest and juice lines read "1 large lemon, zest" rather than "zest of 1 lemon".
- Unit systems (metric display) are not handled.

## Links
- spec R9, R10, R13; `lib/recipes/`; `scripts/content-migration/catalog.ts` (merge and variant tables); pack `notion` (structure-content-for-the-features); steps/04, steps/05.
