# API Specification

Interactive reference: https://nex.stei.site/api/docs. Download the [OpenAPI contract](openapi.json) or [Postman collection](postman_collection.json).

Base path: `/api`. Requests and responses are JSON. Private routes need the `lb_session` cookie set by register or login.

Errors use one shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid input", "fields": [{ "path": "email", "message": "..." }] } }
```

Every route that touches child data checks the caregiver-child relationship and returns `404` when it does not exist.

## Auth

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/register` | `{ email, password, displayName }`, rate limited |
| POST | `/auth/login` | `{ email, password }`, rate limited |
| POST | `/auth/logout` | Ends the current session |
| GET | `/auth/me` | Current caregiver |
| PATCH | `/auth/me` | Added: `{ displayName }` |
| POST | `/auth/password` | Added: `{ currentPassword, newPassword }`, revokes other sessions |

## Children and learning profile

| Method | Path | Notes |
|---|---|---|
| GET, POST | `/children` | Create with `{ nickname, targets, preferences, initialNotes? }`. Extra fields such as `diagnosis` return 400 |
| GET, PATCH | `/children/:id` | `{ nickname }` |
| POST | `/children/:id/caregivers` | Added: owner shares access, `{ email, role }` |
| GET | `/children/:id/caregivers` | Added: caregivers with role, owner flag, and `isYou`; no emails |
| DELETE | `/children/:id/caregivers/:caregiverId` | Added: owner removes a caregiver, others may only leave; the owner keeps access (`409 OWNER_ACCESS_REQUIRED`) |
| GET, PATCH | `/children/:id/learning-profile` | `{ preferences?, targets?, initialNotes? }` |
| GET | `/skills` | Skill codes and stages |
| GET | `/children/:id/skills` | Per-skill state |

## Sessions

| Method | Path | Notes |
|---|---|---|
| POST | `/children/:id/sessions` | `{ type?, durationMinutes?, skillCodes? }` |
| GET | `/children/:id/sessions/resumable` | Added: latest unfinished session |
| GET | `/sessions/:id` | Session with steps, never answer rules |
| PATCH | `/sessions/:id/start` | Added |
| PATCH | `/sessions/:id/pause` | |
| PATCH | `/sessions/:id/resume` | |
| PATCH | `/sessions/:id/stop` | Added: saves state, can be resumed |
| POST | `/sessions/:id/steps/:stepId/results` | Requires `Idempotency-Key` |
| POST | `/sessions/:id/steps/:stepId/advance` | Added: moves on. Finishing the last step completes the session |

Start, stop, and advance were added because the required journeys need them and a generic update would bypass the session state machine.

```http
POST /api/sessions/{id}/steps/{stepId}/results
Idempotency-Key: 9f1c2d3e4b5a69788796a5b4c3d2e1f0

{ "answer": { "type": "choice", "value": "A" }, "supportUsed": ["AUDIO"] }
```

Answer types are `choice`, `order`, `completed`, and `caregiver_confirmed`. The first request returns `201`. A replay returns `200` with `replayed: true`. The same key with a different payload returns `409 IDEMPOTENCY_CONFLICT`.

## Progress and caregiver support

| Method | Path | Notes |
|---|---|---|
| GET | `/children/:id/progress` | Per-skill progress |
| GET | `/children/:id/progress/:skillCode` | Progress and history |
| POST | `/children/:id/progress/:skillCode/review` | Added: `{ decision: "ADVANCE" or "KEEP_PRACTICING" }` |
| GET, PATCH | `/children/:id/routines` | `{ days, time, durationMinutes, breakMinutes, remindersEnabled }` |
| GET | `/children/:id/notes` | Added: optional `?skill=` |
| POST | `/children/:id/notes` | `{ body, skillCode?, sessionId? }` |
| GET | `/children/:id/summaries` | Added: read-only `SessionCompleted` summaries |
| GET | `/children/:id/report?from&to` | Added: period report (default last 30 days, at most one year) with totals per skill, current stage, and notes |
| GET | `/dashboard` | Added: every accompanied child with sessions in the last 7 days, last session, and skill stages |

## Materials and integration

| Method | Path | Notes |
|---|---|---|
| GET | `/materials?skill=&level=&format=` | Includes `source`, `degraded`, and `reason` |
| GET | `/materials/stored` | Added: valid stored materials |
| GET | `/activities?skill=&level=` | Without answer rules |
| GET | `/integrations/status` | Reachability, stored counts, recent calls |
| GET | `/partner/skills` | Cross-group, needs `X-API-Key` with `skills:read`; 60 requests per minute per key |
| GET | `/health` | Database check |

## Proposed provider contract

The agreements with k02-NusaJejak and k02-Senandika Sunyi (endpoints, data format, call limits, contacts) are recorded in `apps/integration/README.txt`, section 6. The contract below is the generic shape the integration ACL accepts from a material provider.

```http
GET {MATERIAL_PROVIDER_URL}/materials?skill_code=READING&level=1&format=VISUAL
```

```json
{ "data": [{ "material_id": "reading-l1-visual", "version": 1, "skill_code": "READING", "level": 1, "format": "VISUAL", "media_url": "https://cdn.example.test/a.png", "title": "Mengenal huruf" }] }
```

```http
GET {ACTIVITY_PROVIDER_URL}/activities?skill_code=COUNTING&level=1
```

```json
{ "data": [{ "activity_id": "count-qty-3", "version": 1, "skill_code": "COUNTING", "level": 1, "title": "Hitung apel", "steps": [{ "instruction": "Ada berapa apel?", "options": ["2", "3", "5"] }], "example": "...", "hint": "...", "answer_rule": { "type": "exact", "value": "3" } }] }
```

`title`, `example`, `hint`, and activity `level` are optional. `answer_rule.type` is `exact`, `ordered`, `completion`, or `caregiver_confirmation`.

### Data transformation example

| Provider field | Internal field |
|---|---|
| `activity_id` | `activityId` |
| `version: 1` | `version: "1"` |
| `skill_code` | `skillCode` |
| `steps[].options` with an `exact` rule | `response: { kind: "choice", options }` |
| `steps[].target` with a `completion` rule | `response: { kind: "trace", target }` |
| `answer_rule` | `answerRule`, kept on the server |


## Access for another course group

Contact NEX (Ibrahim Ferizarizqi Permana, 18224120; Adham Sachadeva Purwadi, 18224030) through the class communication channel. Include the group name and the requested `skills:read` scope. We issue a separate key for each group; do not share it in a public document or API Registry cell.

An operator runs `npm run api-key:create -w @langkahbelajar/api -- <group-name> skills:read` in the backend environment. The command prints the key once; send it privately to the requesting group. Only a SHA-256 hash is stored in `api_clients`. To revoke that group's key, set `active=false` for its client record. Reissue a new key if it leaks. A missing/invalid key returns 401; a key lacking `skills:read` returns 403. Each key may make 60 requests per minute; beyond that the API returns 429 `RATE_LIMITED` with a `Retry-After` header. The data changes rarely, so partners should cache it for at least one hour.

The partner endpoint is `GET /api/partner/skills`. It returns metadata for the six supported learning skills. A partner key cannot read children, sessions, progress, or caregiver notes. No partner-specific real key or password belongs in the checked-in Postman collection.

## Synthetic test access

Use `POST /api/auth/register` with a unique `@example.test` email, a display name, and a password of 10–128 characters. No pre-existing shared password is required. Use only synthetic child profiles. Register/login returns a user and sets an HttpOnly session cookie. Postman manages this cookie in its cookie jar; curl uses `-c session.cookies` and `-b session.cookies`. Use an HTTPS URL for the production secure cookie.

In Swagger UI, use Register/Login on the same origin and then try private operations. Browsers do not allow JavaScript to set a Cookie header manually. If the browser's cookie restrictions prevent private Swagger requests, use Postman or the curl cookie jar. Partner-key authorization through the Authorize button is supported independently.

## API Registry and submission

Base URL: `https://nex.stei.site/api`; documentation: `https://nex.stei.site/api/docs`; repository: `https://github.com/adhsuch/LangkahBelajar`; downloadable course document: `https://nex.stei.site/api/README.pdf`.

Register these URLs in the class API Registry and submit the service URL, repository URL, and README.pdf as requested by the course deck. Registry publication and real partner integration are separate checks and must be recorded only after they are verified.
