---
name: schema-tolerant-reads
applies_when: querying a Notion data source or mapping pages to application types
class: should
---
Request only properties the data source has: retrieve the schema first and pass the intersection as `filter_properties` (since API 2026-12-01 a query returns only titles without it). Map pages to plain typed data at one boundary, treat a missing or retyped optional column as empty, and test the mappers with fixtures shaped like real API pages. Paginate with the SDK helper, not a hand-written loop.
**Bad:** passing a column name that was renamed and failing the whole build, or reading `page.properties.Tags.multi_select` in a component.
**Good:** `mapRecipe(page)` returns `{ tags: [] }` when `Tags` is gone, and a test proves it.
