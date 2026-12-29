---
name: internal-links
applies_when: adding or changing links, redirects or route transitions inside the app
class: should
paths: ["**/*.{ts,tsx,js,jsx}"]
---
Use `Link` from `next/link` for routes the app owns and `useRouter` from `next/navigation` only when a link cannot express the interaction. Use plain anchors for external URLs, downloads, `mailto:` and `tel:`, with `rel="noopener noreferrer"` when they open a new tab. Keep native link behavior: keyboard activation, modifier-click, no nested anchors or clickable wrappers that replace a link. Map ids to URLs through the project's one URL mapper, not string-built paths. Shared UI takes a link renderer from the app instead of importing the router.
**Bad:** `window.location.href = '/cookbook'` for a normal transition, or a path assembled with template strings in a component.
**Good:** `<Link href={mapPageUrl(id)}>` where `mapPageUrl` owns slugs and query parameters.
**Exceptions:** deliberate full-page navigation (auth redirects, file downloads).
