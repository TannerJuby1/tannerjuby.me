---
name: typed-api-contract
applies_when: FastAPI routes and Pydantic schemas
class: should
paths: ["**/routers/**","**/schemas*","**/main.py"]
---
Every route has request and response Pydantic models, `response_model`, an explicit status code and tags; ORM objects are never returned directly. The OpenAPI spec is the contract, so re-export it when routes change.
**Bad:** `return db_row` from a handler.
**Good:** `-> ConsultantRead` built from the row.
