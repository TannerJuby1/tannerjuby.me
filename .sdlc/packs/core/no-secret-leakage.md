---
name: no-secret-leakage
applies_when: code that handles credentials, tokens, keys or connection strings; not for clearly fake values in tests
class: must
---
Never put a secret in code, logs, error messages, docs or committed files.
**Why:** a leaked key must be rotated everywhere it was used.
**Bad:** `API_KEY = "sk-live-abc123"`
**Good:** read it from the environment or the platform's secret store.
**Exceptions:** clearly fake values in tests.
