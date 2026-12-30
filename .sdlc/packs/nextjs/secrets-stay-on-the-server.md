---
name: secrets-stay-on-the-server
applies_when: adding or reading an environment variable, token or API key
class: must
---
Secrets have no `NEXT_PUBLIC_` prefix, are read only in server code (mark the module `server-only`), and never reach a client component, a log line or an error message. The local env file is gitignored and `.env.example` lists the names without values.
**Bad:** `NEXT_PUBLIC_NOTION_TOKEN`, or a token read inside a `'use client'` file.
**Good:** `import 'server-only'` in the data module, the token read lazily, and a clear error that names the variable (not its value) when it is missing.
