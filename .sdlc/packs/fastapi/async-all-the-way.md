---
name: async-all-the-way
applies_when: FastAPI handlers and database access
class: should
paths: ["**/*.py"]
---
`async def` handlers use the async session from a dependency; never block the event loop with sync DB or HTTP calls. Expected failures raise `HTTPException` with a specific status (404, 409, 422), not a 500.
