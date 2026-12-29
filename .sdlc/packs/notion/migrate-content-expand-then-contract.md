---
name: migrate-content-expand-then-contract
applies_when: moving or restructuring live Notion content, or importing content into a new structure
class: must
---
Build the new structure beside the old and never edit, move or delete live pages while migrating. Make the migration re-runnable and idempotent, keyed on a stable legacy id; look at the real data before writing parsing rules; audit after each run (counts, identities such as URL slugs, relations) through the same read path the site uses. Switch the site only after the audit, then retire the old content in a separate, confirmed step. Parsing logic is typed and tested in the repo even when the writes go through a tool outside it.
**Bad:** moving the public home page into the new CMS tree to "tidy up" while the live site reads it.
**Good:** copy and transform into new databases, verify, deploy against the new ones, then trash the old pages.
