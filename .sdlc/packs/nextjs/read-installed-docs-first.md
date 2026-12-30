---
name: read-installed-docs-first
applies_when: using or changing a Next.js API: routing, caching, revalidation, data fetching, metadata, config, or anything a release may have changed
class: should
---
The installed Next.js can differ from what you remember. Before writing, read the guide for the API in the version's own docs (`node_modules/next/dist/docs/` where shipped, otherwise the docs for the installed version) and heed deprecation notices.
**Bad:** `revalidateTag('posts')` written from memory, when the installed version requires a second argument.
**Good:** open the installed `revalidateTag` page, copy its current signature and semantics.
