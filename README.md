# DevAssist AI

An AI-powered developer productivity backend. Developers submit software issues, request an automated first-pass AI analysis, and track that analysis through a background worker — all through a small, clean REST API.

**Capstone submission:** FlyRank Internship Backend AI Engineering Capstone — *"Your 10x Solution"*
**Author:** Moamen Abouhaty

---

## 1. Project Overview

DevAssist AI lets a developer register an account, log in, submit a software issue (title, description, code snippet, language, severity), and request an AI-generated first-pass analysis of that issue. The analysis is produced asynchronously by a background worker and includes a probable root cause, an explanation, recommended next actions, a confidence score, and known risks. The developer can then poll for the result and track the issue's status over time.

## 2. Problem Statement

When developers encounter a new bug or issue report, a meaningful amount of time goes into just the *first pass*: reading the report, forming a hypothesis about the root cause, and deciding what to investigate first. This initial triage is repetitive and often mechanical, but it still takes real time away from actually fixing things.

## 3. The 10x Claim

> DevAssist AI makes the first-pass analysis of a software issue up to 10x faster by automating the initial investigation and organizing the result in one backend workflow.

This is a claim about speeding up the *first pass*, not a guarantee of correctness. A human developer should always review the AI's output before acting on it.

## 4. Key Features

1. **Authentication** — register, log in, JWT-protected routes, current-user endpoint.
2. **Issue management** — create, list, view, update, and delete software issues, scoped strictly to the authenticated user.
3. **AI issue analysis** — a dedicated AI service that produces a structured analysis (root cause, explanation, recommended actions, confidence, risks).
4. **Background processing** — a scheduled worker picks up queued issues and processes them asynchronously, outside the HTTP request/response cycle.
5. **Analysis/status tracking** — every issue has an `analysisStatus` (`none → queued → processing → completed/failed`) that can be polled at any time.

## 5. Technology Stack

- Node.js + Express.js (REST API)
- MongoDB + Mongoose (database)
- JWT (`jsonwebtoken`) + bcrypt (authentication)
- `node-cron` (background/scheduled worker)
- A dedicated AI service that calls an LLM API, with a built-in demo/mock mode
- Jest + Supertest + `mongodb-memory-server` (testing)
- Plain JavaScript (no TypeScript), CommonJS modules

## 6. Architecture Overview

```
HTTP request
   -> routes/*.routes.js        (URL + HTTP method mapping, auth requirement)
   -> middleware/*               (auth check, input validation)
   -> controllers/*.controller.js (parse request, call a service, shape response)
   -> services/*.service.js      (business logic, database access)
   -> models/*.js                 (Mongoose schemas)

Background flow
   POST /api/issues/:id/analyze -> issue.service.queueIssueForAnalysis()
       -> Issue.analysisStatus = "queued"
   jobs/issue-analysis.job.js (node-cron, runs every N seconds)
       -> services/background.service.processQueuedIssuesBatch()
           -> services/ai.service.analyzeIssue()  (real LLM call OR demo mode)
           -> Issue.analysisStatus = "completed" | "failed"
```

The AI call is never made directly inside the HTTP request handler for `/analyze`. That endpoint only flips the issue to `queued` and returns immediately (`202 Accepted`). A separate scheduled worker does the actual analysis, which is a realistic pattern for anything that could be slow or fail (LLM calls included).

## 7. Five FlyRank Concepts Implemented

| FlyRank Concept | Implementation | Location |
|---|---|---|
| API Endpoints | REST API (Express routers, controllers, consistent JSON responses) | `src/routes/`, `src/controllers/` |
| Database | MongoDB with Mongoose models, indexes, and per-user relationships | `src/models/`, `src/config/database.js` |
| Authentication | JWT issuance + verification, bcrypt password hashing, auth middleware | `src/services/auth.service.js`, `src/utils/jwt.js`, `src/middleware/auth.middleware.js` |
| Background Jobs | `node-cron` scheduled worker that processes queued issues | `src/jobs/issue-analysis.job.js`, `src/services/background.service.js` |
| LLM Integration | Dedicated AI service with real-LLM mode and a labeled demo/mock mode | `src/services/ai.service.js` |

## 8. Project Structure

```
devassist-ai/
  src/
    config/
      database.js
      env.js
    controllers/
      auth.controller.js
      issue.controller.js
      ai.controller.js
    middleware/
      auth.middleware.js
      error.middleware.js
      validation.middleware.js
    models/
      User.js
      Issue.js
    routes/
      auth.routes.js
      issue.routes.js
      ai.routes.js
    services/
      auth.service.js
      issue.service.js
      ai.service.js
      background.service.js
    jobs/
      issue-analysis.job.js
    utils/
      jwt.js
      logger.js
      validators.js
    app.js
    server.js
  scripts/
    seed.js
  tests/
    auth.test.js
    issues.test.js
    ai.test.js
    helpers/db.js
  docs/
    API.md
  .env.example
  .gitignore
  jest.config.js
  package.json
  README.md
  My 10x Solution - Moamen Abouhaty.md
```

## 9. Environment Variables

Copy `.env.example` to `.env` and fill in the values you need:

| Variable | Purpose | Required? |
|---|---|---|
| `PORT` | HTTP port for the API server | No (default `5000`) |
| `MONGODB_URI` | MongoDB connection string | Yes |
| `JWT_SECRET` | Secret used to sign JWTs | Yes in production; a dev/test default is used otherwise (see console warning) |
| `JWT_EXPIRES_IN` | JWT expiry (e.g. `7d`) | No (default `7d`) |
| `LLM_API_KEY` | API key for the real LLM call | No — omit it to run in demo mode |
| `LLM_MODEL` | Model name used for real LLM calls | No |
| `LLM_API_URL` | LLM API endpoint | No |
| `NODE_ENV` | `development`, `test`, or `production` | No |
| `AI_DEMO_MODE` | Force demo/mock AI mode even if a key is present | No (default `true`) |
| `ANALYSIS_WORKER_INTERVAL_SECONDS` | How often the background worker checks for queued issues | No (default `10`) |

**No API key is required to run or demo this project.** If `LLM_API_KEY` is empty (or `AI_DEMO_MODE=true`), the AI service returns a clearly labeled mock analysis instead of calling a real LLM.

## 10. Installation

```bash
git clone <your-repo-url>
cd devassist-ai
npm install
cp .env.example .env
```

Edit `.env` and set at least `MONGODB_URI` and `JWT_SECRET`.

## 11. MongoDB Setup

Any of the following work:

- **Local MongoDB Community Edition** — install it, then run `mongod` (or let your OS service manager run it), and use `MONGODB_URI=mongodb://127.0.0.1:27017/devassist_ai`.
- **MongoDB Atlas free tier** — create a free cluster and paste its connection string into `MONGODB_URI`.
- **Docker** — `docker run -d -p 27017:27017 --name devassist-mongo mongo:7`.

## 12. Seed Instructions

Populates a demo user and several realistic example issues (including one already completed and one already failed, to show every analysis status).

```bash
npm run seed
```

Demo login created by the seed script:

- Email: `demo@devassist.local`
- Password: `DemoPass123!`

## 13. Starting the Server

```bash
npm start
```

This starts the HTTP API **and** the background worker in the same process (see below), so a single command is enough for a full demo.

For auto-restart on file changes during development:

```bash
npm run dev
```

## 14. Starting the Background Worker

The worker is started automatically inside `npm start` (see `src/server.js`). If you prefer to run it as a **separate process** (closer to a real production deployment), you can instead run:

```bash
npm run worker
```

in a second terminal, in addition to running the HTTP server. Either approach is valid; both use the exact same code path (`src/jobs/issue-analysis.job.js`).

## 15. Running Tests

```bash
npm test
```

Tests use an isolated in-memory MongoDB instance (`mongodb-memory-server`) and the AI service's demo mode, so they are deterministic and require no external services or API keys. Note: the first run of `mongodb-memory-server` downloads a local MongoDB binary, which requires outbound internet access once (it is then cached locally).

## 16. API Endpoint Documentation

Full endpoint documentation with request/response examples lives in [`docs/API.md`](./docs/API.md). Summary:

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

POST   /api/issues
GET    /api/issues
GET    /api/issues/:id
PATCH  /api/issues/:id
DELETE /api/issues/:id

POST   /api/issues/:id/analyze
GET    /api/issues/:id/analysis

GET    /api/health
```

## 17. Authentication Flow

1. `POST /api/auth/register` — hashes the password with bcrypt, creates a `User`, returns a signed JWT.
2. `POST /api/auth/login` — verifies the password with bcrypt, returns a signed JWT.
3. Subsequent requests send `Authorization: Bearer <token>`.
4. `src/middleware/auth.middleware.js` verifies the token, loads the user, and attaches it to `req.user`.
5. All issue and AI-analysis routes require this middleware, and all issue lookups are scoped to `req.user._id` — one user can never read, modify, or analyze another user's issues (an attempt returns `404`, not `403`, to avoid confirming that the issue exists at all).

## 18. AI Integration

`src/services/ai.service.js` is the **only** place in the codebase that talks to an LLM. It:

- Builds a small, constrained prompt from the issue's title, description, language, severity, and code snippet.
- Asks the model to return **only** a JSON object with fixed keys: `probableRootCause`, `explanation`, `recommendedActions`, `confidence`, `risks`.
- Parses and sanitizes that JSON before saving it — no arbitrary/unbounded AI output is stored or returned.
- Falls back to a demo/mock analysis if no `LLM_API_KEY` is configured.

## 19. Demo Mode

If `LLM_API_KEY` is empty, or `AI_DEMO_MODE=true` (the default), the AI service returns a mock analysis. Every field in a demo-mode response is prefixed or flagged with `[DEMO MODE]`, and the analysis object includes `"demoMode": true`, so it is never confused with a real model response. This lets the entire project — including tests — run with zero paid services and no API key.

## 20. Five-Minute Demo Path

```bash
# 1. Start MongoDB (choose one)
mongod
# or: docker run -d -p 27017:27017 --name devassist-mongo mongo:7

# 2. Install & configure
npm install
cp .env.example .env    # set MONGODB_URI and JWT_SECRET

# 3. Seed demo data
npm run seed

# 4. Start the backend (API + background worker)
npm start

# 5. In a new terminal: log in as the seeded demo user
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@devassist.local","password":"DemoPass123!"}'
# copy the "token" from the response

# 6. Create a new issue
curl -X POST http://localhost:5000/api/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"App crashes on launch","description":"TypeError thrown immediately after startup on a clean install.","language":"javascript","severity":"high"}'
# copy the "_id" of the created issue

# 7. Queue it for AI analysis
curl -X POST http://localhost:5000/api/issues/<issueId>/analyze \
  -H "Authorization: Bearer <token>"

# 8. Wait a few seconds for the background worker to pick it up, then fetch the result
curl http://localhost:5000/api/issues/<issueId>/analysis \
  -H "Authorization: Bearer <token>"

# 9. Show authentication protection (should return 401)
curl http://localhost:5000/api/issues

# 10. Show the health endpoint
curl http://localhost:5000/api/health
```

## 21. Security Notes

- Passwords are never stored in plaintext; bcrypt with 10 salt rounds is used.
- `passwordHash` is excluded from all API responses (`select: false` + a `toJSON` transform).
- JWTs are signed with a secret read only from `JWT_SECRET`; no secret is hardcoded.
- All issue and analysis routes require a valid JWT and are scoped to the authenticated user.
- Input is validated before it reaches the database layer.
- All errors flow through one centralized error handler with consistent JSON shape; stack traces are only included outside of production.
- `.env` is git-ignored; only `.env.example` (placeholders only) is committed.

## 22. Scope / Non-Goals

This project intentionally implements **exactly five** features (authentication, issue management, AI issue analysis, background processing, analysis/status tracking) and nothing more. It does **not** include a mobile app, payment processing, a full admin dashboard, social features, a frontend framework, microservices, or any cloud infrastructure that requires payment.

> **Non-goal:** DevAssist AI does not attempt to replace professional developers or provide guaranteed bug fixes. It provides an automated first-pass analysis to accelerate investigation.

## 23. Future Ideas

- Webhooks/notifications when an analysis completes.
- Rate limiting per user on analysis requests.
- Support for multiple LLM providers behind the same `ai.service` interface.
- Pagination and filtering on `GET /api/issues`.

## 24. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Server fails to start with a MongoDB connection error | Check `MONGODB_URI` in `.env` and confirm MongoDB is running and reachable. |
| `401 UNAUTHORIZED` on every request | Missing or malformed `Authorization: Bearer <token>` header, or an expired token — log in again. |
| Analysis stays `queued` forever | Confirm the background worker is running — either embedded (`npm start`) or standalone (`npm run worker`) — and check the console logs for worker ticks. |
| AI analysis always says `[DEMO MODE]` | Expected when `LLM_API_KEY` is empty or `AI_DEMO_MODE=true`. Set a real key and `AI_DEMO_MODE=false` to call a real LLM. |
| Tests hang on first run | `mongodb-memory-server` is downloading a MongoDB binary the first time; this requires a working internet connection and may take a minute. |

## 25. Capstone Submission Information

- **Program:** FlyRank Internship Backend AI Engineering Capstone
- **Track:** "Your 10x Solution"
- **Project:** DevAssist AI
- **Author:** Moamen Abouhaty
- **Capstone overview document:** [`My 10x Solution - Moamen Abouhaty.md`](./My%2010x%20Solution%20-%20Moamen%20Abouhaty.md)
