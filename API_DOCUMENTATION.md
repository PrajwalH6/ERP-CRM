# API documentation

The local API origin is http://localhost:8888. JSON responses generally include success, result and message. Protected calls use an Authorization header containing a Bearer token from login.

| Method and path | Purpose |
| --- | --- |
| GET /health | Database and JWT configuration readiness. Returns 200 when ready and 503 otherwise. |
| GET /api/setup/status | Reports setup and database status. |
| POST /api/login | Accepts email, password and optional remember. Returns the administrator session token. |
| POST /api/logout | Revokes the authenticated token. |
| POST /api/forgetpassword | Requests recovery email when configured. |
| POST /api/resetpassword | Submits the recovery token and replacement password. |
| GET /api/:entity/list | Paginated listing. Query options include page, items, filter and equal. |
| GET /api/:entity/read/:id | Reads a record. |
| POST /api/:entity/create | Creates a record. |
| PATCH /api/:entity/update/:id | Updates a record. |
| DELETE /api/:entity/delete/:id | Soft-deletes a record where supported. |
| GET /api/:entity/search | Searches fields using the q query parameter. |
| GET /api/:entity/summary | Returns counts or business aggregates for the entity. |
| GET /download/:entity/:file | Generates and downloads an authenticated invoice, quote or payment PDF. |

Entity-specific validation and routes are defined under backend/src/routes and backend/src/controllers. See doc/03-backend-api-reference.md for the upstream route reference.
