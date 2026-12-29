---
name: choose-revalidation-on-purpose
applies_when: tagging cached data or revalidating after a content change
class: should
---
Tag every cached read, and pick the invalidation behavior deliberately. In current versions `revalidateTag(tag, 'max')` serves stale content once while it refreshes in the background; `{ expire: 0 }` makes the next request wait for fresh data. Use `expire: 0` when "the next visit must show my edit" is the requirement, and `'max'` when a brief delay is fine. Keep a time-based fallback in case an event is missed.
**Bad:** the one-argument `revalidateTag(tag)` (deprecated), or `'max'` where an editor expects an immediate refresh.
**Good:** a signed webhook route that calls `revalidateTag('notion-recipes', { expire: 0 })`, plus a one-hour `revalidate` as the fallback.
