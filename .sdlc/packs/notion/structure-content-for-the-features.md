---
name: structure-content-for-the-features
applies_when: designing or changing Notion databases, properties or relations that the site computes on
class: should
---
Model what the UI calculates on as typed properties and relations, not as text parsed at runtime. When one thing relates to many and each relationship has its own values (an ingredient used by many recipes, with a different quantity in each), keep the thing in its own database and the relationship in a join database that carries those values. Fold a variant that only describes texture, grade, colour or form into its base and keep the specific kind on the join row; keep different products separate. Keep the original text in a raw field so nothing is lost. A text parser belongs in a one-off migration, never in the request path.
**Bad:** scaling a recipe by regex-reading "1 1/2 tbsp (13 grams) poppy seeds" in the browser; one "Butter" entry copied into every recipe.
**Good:** `Quantity`, `Unit`, `Grams`, `Scales` on a line that relates a recipe to one shared Butter; scaling is arithmetic over stored numbers.
