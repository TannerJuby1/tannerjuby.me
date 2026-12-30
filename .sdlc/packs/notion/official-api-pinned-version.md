---
name: official-api-pinned-version
applies_when: reading from or writing to Notion in code
class: must
---
Use the official REST API through its SDK and set the `Notion-Version` explicitly. The SDK's default version can lag the one whose behavior you rely on. New code never calls Notion's private, undocumented endpoints; code that does (a legacy renderer) is being retired, not extended.
**Bad:** `new Client({ auth })` and relying on whatever version the SDK defaults to.
**Good:** `new Client({ auth, notionVersion: '2026-12-01' })`, the version written once in one module.
**Exceptions:** a documented legacy path that is scheduled for removal.
