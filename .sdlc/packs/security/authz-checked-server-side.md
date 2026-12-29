---
name: authz-checked-server-side
applies_when: any endpoint or action that reads or changes user-owned data
class: must
---
Identity comes from the platform or session, never from a client-supplied field. Check authorization on the server for every read and write, not only in the UI.
**Bad:** an endpoint that trusts `user_id` from the request body.
**Good:** the caller is resolved once from the verified identity and used to scope the query.
