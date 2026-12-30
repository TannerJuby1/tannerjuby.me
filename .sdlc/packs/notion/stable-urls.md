---
name: stable-urls
applies_when: deriving page URLs or slugs from Notion content, or changing how a page is routed
class: must
---
A page's URL comes from an explicit `Slug` property when set, otherwise a deterministic normalization of its title. Existing URLs do not change without a redirect. A test compares the generated slugs for every page against the list of URLs the live site serves, and checks for collisions. The sitemap is built from the databases, not from a crawl.
**Bad:** renaming a title and silently moving its page to a new URL.
**Good:** a slug test that fails when any live path is no longer produced.
