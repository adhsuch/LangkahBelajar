# Course API documentation implementation plan

Goal: publish usable Swagger UI and a complete API contract at /api/docs, and provide the course README.pdf with architecture, endpoints, access, and request examples.

Architecture: serve pinned Swagger UI assets and the OpenAPI contract from the existing Nginx gateway. Derive request schemas from shared Zod validators, describe responses from the API routes, and keep application behavior unchanged. Preserve the course tunnel origins on ports 80 and 1122.

- [x] Add request, query, path, header, response, and error contracts for every existing operation.
- [x] Serve Swagger UI and a downloadable Postman collection from the same API origin.
- [x] Document per-group key creation/revocation, synthetic test accounts, curl examples, and submission links.
- [x] Deploy documentation to the STB, validate Nginx, and verify Swagger rendering and representative requests.
- [x] Export a plain Indonesian README.pdf with screenshots and record actual verification results and remaining external blockers.

Constraints: no real credentials in tracked files, no database reset or volume deletion, no commit or push without a new explicit request. API Registry edits and partner identities require verified class records.
