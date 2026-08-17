# DevAssist AI — API Documentation

Base URL (local): `http://localhost:5000`

All request and response bodies are JSON. All responses follow one of these two shapes:

**Success**
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": { ... }
}
```

**Error**
```json
{
  "success": false,
  "message": "Human-readable error message",
  "error": "ERROR_CODE"
}
```

Authenticated endpoints require this header:

```
Authorization: Bearer <jwt-token>
```

---

## Health

### `GET /api/health`

- **Auth required:** No

**Example request**
```bash
curl http://localhost:5000/api/health
```

**Example response — `200 OK`**
```json
{
  "success": true,
  "message": "Service is healthy",
  "data": {
    "status": "ok",
    "environment": "development",
    "timestamp": "2026-08-18T10:00:00.000Z",
    "database": "connected",
    "aiDemoMode": true
  }
}
```

**Status codes:** `200`

---

## Auth

### `POST /api/auth/register`

- **Auth required:** No

**Request body**
```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "SuperSecret123"
}
```

**Example request**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","password":"SuperSecret123"}'
```

**Example response — `201 Created`**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "66aa11...",
      "name": "Ada Lovelace",
      "email": "ada@example.com",
      "createdAt": "2026-08-18T10:00:00.000Z",
      "updatedAt": "2026-08-18T10:00:00.000Z"
    },
    "token": "eyJhbGciOi..."
  }
}
```

**Status codes:** `201` created, `400` validation error, `409` email already in use

---

### `POST /api/auth/login`

- **Auth required:** No

**Request body**
```json
{
  "email": "ada@example.com",
  "password": "SuperSecret123"
}
```

**Example request**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","password":"SuperSecret123"}'
```

**Example response — `200 OK`**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { "_id": "66aa11...", "name": "Ada Lovelace", "email": "ada@example.com" },
    "token": "eyJhbGciOi..."
  }
}
```

**Status codes:** `200` success, `400` validation error, `401` invalid credentials

---

### `GET /api/auth/me`

- **Auth required:** Yes

**Example request**
```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <token>"
```

**Example response — `200 OK`**
```json
{
  "success": true,
  "message": "Current user retrieved",
  "data": {
    "user": { "_id": "66aa11...", "name": "Ada Lovelace", "email": "ada@example.com" }
  }
}
```

**Status codes:** `200` success, `401` missing/invalid/expired token

---

## Issues

All issue endpoints require authentication and are scoped to the authenticated user. Accessing another user's issue returns `404 ISSUE_NOT_FOUND`, not `403`.

### `POST /api/issues`

- **Auth required:** Yes

**Request body**
```json
{
  "title": "App crashes on launch",
  "description": "TypeError thrown immediately after startup on a clean install.",
  "codeSnippet": "function init() { return user.profile.name; }",
  "language": "javascript",
  "severity": "high"
}
```
`title` and `description` are required. `codeSnippet`, `language`, and `severity` are optional (`severity` must be one of `low`, `medium`, `high`, `critical`).

**Example request**
```bash
curl -X POST http://localhost:5000/api/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"App crashes on launch","description":"TypeError thrown immediately after startup.","language":"javascript","severity":"high"}'
```

**Example response — `201 Created`**
```json
{
  "success": true,
  "message": "Issue created successfully",
  "data": {
    "issue": {
      "_id": "66bb22...",
      "title": "App crashes on launch",
      "description": "TypeError thrown immediately after startup.",
      "codeSnippet": "",
      "language": "javascript",
      "severity": "high",
      "status": "open",
      "analysisStatus": "none",
      "aiAnalysis": null,
      "aiRecommendations": [],
      "user": "66aa11...",
      "createdAt": "2026-08-18T10:05:00.000Z",
      "updatedAt": "2026-08-18T10:05:00.000Z"
    }
  }
}
```

**Status codes:** `201` created, `400` validation error, `401` unauthenticated

---

### `GET /api/issues`

- **Auth required:** Yes
- **Query params:** `status` (optional) — filter by `open`, `in_progress`, `resolved`, or `closed`

**Example request**
```bash
curl "http://localhost:5000/api/issues?status=open" \
  -H "Authorization: Bearer <token>"
```

**Example response — `200 OK`**
```json
{
  "success": true,
  "message": "Issues retrieved successfully",
  "data": {
    "issues": [ { "_id": "66bb22...", "title": "App crashes on launch", "...": "..." } ],
    "count": 1
  }
}
```

**Status codes:** `200` success, `401` unauthenticated

---

### `GET /api/issues/:id`

- **Auth required:** Yes

**Example request**
```bash
curl http://localhost:5000/api/issues/66bb22... \
  -H "Authorization: Bearer <token>"
```

**Example response — `200 OK`**
```json
{
  "success": true,
  "message": "Issue retrieved successfully",
  "data": { "issue": { "_id": "66bb22...", "title": "App crashes on launch", "...": "..." } }
}
```

**Status codes:** `200` success, `401` unauthenticated, `404` not found / not owned by this user

---

### `PATCH /api/issues/:id`

- **Auth required:** Yes

**Request body** (any subset of the following)
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "codeSnippet": "...",
  "language": "javascript",
  "severity": "critical",
  "status": "in_progress"
}
```

**Example request**
```bash
curl -X PATCH http://localhost:5000/api/issues/66bb22... \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status":"in_progress"}'
```

**Example response — `200 OK`**
```json
{
  "success": true,
  "message": "Issue updated successfully",
  "data": { "issue": { "_id": "66bb22...", "status": "in_progress", "...": "..." } }
}
```

**Status codes:** `200` success, `400` validation error, `401` unauthenticated, `404` not found / not owned

---

### `DELETE /api/issues/:id`

- **Auth required:** Yes

**Example request**
```bash
curl -X DELETE http://localhost:5000/api/issues/66bb22... \
  -H "Authorization: Bearer <token>"
```

**Example response — `200 OK`**
```json
{ "success": true, "message": "Issue deleted successfully", "data": null }
```

**Status codes:** `200` success, `401` unauthenticated, `404` not found / not owned

---

## AI Analysis

### `POST /api/issues/:id/analyze`

- **Auth required:** Yes

Queues the issue for AI analysis. The AI call itself happens asynchronously in the background worker — this endpoint only flips `analysisStatus` to `queued` and returns immediately.

**Example request**
```bash
curl -X POST http://localhost:5000/api/issues/66bb22.../analyze \
  -H "Authorization: Bearer <token>"
```

**Example response — `202 Accepted`**
```json
{
  "success": true,
  "message": "Issue queued for AI analysis. Poll GET /api/issues/:id/analysis for the result.",
  "data": {
    "issueId": "66bb22...",
    "analysisStatus": "queued",
    "analysisCreatedAt": "2026-08-18T10:10:00.000Z",
    "demoMode": true
  }
}
```

**Status codes:** `202` queued, `401` unauthenticated, `404` not found / not owned, `409` analysis already queued/in progress

---

### `GET /api/issues/:id/analysis`

- **Auth required:** Yes

**Example request**
```bash
curl http://localhost:5000/api/issues/66bb22.../analysis \
  -H "Authorization: Bearer <token>"
```

**Example response — `200 OK` (completed)**
```json
{
  "success": true,
  "message": "Analysis status retrieved successfully",
  "data": {
    "analysisStatus": "completed",
    "analysisCreatedAt": "2026-08-18T10:10:00.000Z",
    "aiAnalysis": {
      "probableRootCause": "[DEMO MODE] Likely a logic or state-handling issue in the javascript code related to \"App crashes on launch\".",
      "explanation": "[DEMO MODE] This is a mock analysis generated without calling a real LLM...",
      "recommendedActions": [
        "Reproduce the issue locally with a minimal failing example.",
        "Add temporary logging around the suspected failure point."
      ],
      "confidence": 0.4,
      "risks": ["This is a demo-mode heuristic, not a real model output."],
      "demoMode": true
    },
    "aiRecommendations": [
      "Reproduce the issue locally with a minimal failing example.",
      "Add temporary logging around the suspected failure point."
    ]
  }
}
```

**Status codes:** `200` success (check `analysisStatus` for `none`/`queued`/`processing`/`completed`/`failed`), `401` unauthenticated, `404` not found / not owned
