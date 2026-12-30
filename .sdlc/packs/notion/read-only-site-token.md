---
name: read-only-site-token
applies_when: creating, storing or using a Notion token, or adding a Notion feature to a site
class: must
---
A site that only displays content gets an internal connection with read-only capabilities, shared with only the pages it needs, and the token lives in a server-only environment variable. A personal access token acts as its owner, sees everything they can, and cannot receive webhooks: use it for local scripts, not for production. A feature that writes to Notion gets its own separate connection.
**Bad:** a personal access token in the production environment, or one connection that can both read the site and edit the workspace.
**Good:** `NOTION_TOKEN` from a "Read content" connection shared with one parent page.
