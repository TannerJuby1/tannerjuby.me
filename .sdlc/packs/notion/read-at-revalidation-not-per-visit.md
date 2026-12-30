---
name: read-at-revalidation-not-per-visit
applies_when: deciding when and how a page or component reads from Notion
class: must
---
Notion is read when the cache is empty, when a tag is revalidated or when the fallback interval expires, never per visit. Tag every read, refresh on the page-change webhook, and keep a time fallback. Respect the rate limits (about 3 requests per second per connection) and let the SDK retry. File URLs Notion returns are signed and expire after about an hour: never store them, and serve images through the framework's image pipeline, which also re-encodes them and drops metadata.
**Bad:** calling Notion inside a component on every request, or saving a signed file URL in a database.
**Good:** a cached, tagged data module; a verified webhook route; images rendered through the framework's image component.
