# Step 5: Recipe data layer and scaling
Requirements: R9, R10, R13      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

Retrospective record.

## What changes
- `lib/notion/` reads Ingredients, Recipe Ingredients, Resume Entries, Skill Groups and the new Site Settings fields, plus cached getters.
- `lib/recipes/ingredients.ts` (join, sections, ancestors) and `lib/recipes/scale.ts` (`describeLine`, `lineText`).
- Notion: `Measure` column for weight-scaled lines; `Variant`; `ice` moved to a variant.

## Policies that apply
tdd, notion (structure-content-for-the-features), karpathy.

## Verification
- `pnpm test` → 86 tests; scaling expectations worked out by hand (8 tbsp butter: 1 cup at 2x, 1 1/2 cups at 3x; 2 large eggs at 2x; thirds of a tablespoon never shown).
- All 582 live lines described at 1, 1.5, 2 and 3x → 2,328 combinations, no NaN, blank or broken text; muffins at 2x and pie crust at 1.5x read by eye.

## Functional checks (for the developer to try by hand)
1. (None in a browser yet; the UI comes in step 12.)

Approved: retrospective

## Implementation log
- Commit: `e4633b5`. Found by reading output: "1 1/3 tbsp", "1 cups" and "water, ice"; all fixed with tests.
- Known display gap: "zest of 1 lemon" reads "1 large lemon, zest".
