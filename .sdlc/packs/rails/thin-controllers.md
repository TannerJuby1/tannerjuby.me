---
name: thin-controllers
applies_when: Rails controllers, routes and models
class: should
paths: ["app/controllers/**","app/models/**","config/routes.rb"]
---
RESTful routes, thin controllers, logic in models or plain Ruby objects, and request specs that assert the full response.
**Bad:** query-building and business rules inside an action.
**Good:** the action calls one model or service method.
