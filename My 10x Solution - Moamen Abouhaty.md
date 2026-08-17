# My 10x Solution — Moamen Abouhaty

**Project:** DevAssist AI
**Program:** FlyRank Internship Backend AI Engineering Capstone — "Your 10x Solution"
**GitHub repository:** `<add your repository URL here after pushing>`

---

## 1. What problem am I solving?

When a developer picks up a new bug report or software issue, before they can start fixing anything, they usually have to do a "first pass" over it: read the description, skim the relevant code, form a hypothesis about what's actually wrong, and decide what to check first. This step is repetitive, largely mechanical, and takes real time away from actually solving the problem — especially when a developer is juggling many open issues at once.

**Target user:** an individual developer (or small team) who wants a lightweight place to log issues and get an automated first-pass analysis before diving in manually.

## 2. The 10x claim

> DevAssist AI makes the first-pass analysis of a software issue up to 10x faster by automating the initial investigation and organizing the result in one backend workflow.

This is a claim about speed, not correctness. DevAssist AI does not claim to guarantee a correct diagnosis — it claims to save the time normally spent on the *first* pass, by immediately producing a structured starting point (probable cause, explanation, next actions, confidence, and risks) that a developer can accept, adjust, or discard.

## 3. How did I implement my solution?

DevAssist AI is a small Node.js/Express REST API backed by MongoDB. A developer registers an account, logs in, and submits an issue (title, description, code snippet, language, severity). They can then request AI analysis for that issue; a background worker picks it up, calls a dedicated AI service, and stores a structured result the developer can poll for and read. The whole workflow — submit, queue, process, retrieve — is tracked through a simple status field on the issue.

### The five implemented concepts

**API endpoints.** A REST API built with Express, organized into `routes` → `controllers` → `services` → `models`. It covers authentication (`/api/auth/*`), issue CRUD (`/api/issues`), AI analysis (`/api/issues/:id/analyze`, `/api/issues/:id/analysis`), and a health check (`/api/health`). Every response follows one consistent JSON shape, uses correct HTTP status codes, and validates input before touching the database.

**Database.** MongoDB with Mongoose. Two collections — `User` and `Issue` — with a one-to-many relationship (each issue references its owning user via `ObjectId`). Indexes exist on `user` + `createdAt` (fast per-user issue listing) and on `analysisStatus` (fast lookup of queued work by the background worker). Password hashes are excluded from every JSON response by schema configuration, not by remembering to do it in each controller.

**Authentication.** JWT-based. Passwords are hashed with bcrypt before being stored — plaintext passwords are never persisted. Login and registration both issue a signed JWT; a small auth middleware verifies that token on protected routes and attaches the corresponding user to the request. Every issue and analysis route requires this middleware, and every database query is scoped to `req.user._id`, so one user can never read or modify another user's issues.

**Background jobs.** Requesting analysis (`POST /api/issues/:id/analyze`) does not call the AI model inline — it only marks the issue `queued` and returns immediately. A `node-cron` scheduled job runs on a configurable interval (default every 10 seconds), finds queued issues, and processes them one at a time: `queued → processing → completed` (or `failed` if the AI call throws). This keeps the HTTP request fast and mirrors how a real production system would isolate slow, potentially-flaky external calls from the request/response cycle.

**LLM integration.** One dedicated AI service (`src/services/ai.service.js`) is the only place in the codebase allowed to talk to an LLM. It builds a small, constrained prompt from the issue's fields and asks for a fixed JSON shape back: `probableRootCause`, `explanation`, `recommendedActions`, `confidence`, `risks`. If no `LLM_API_KEY` is configured, the service transparently falls back to a clearly labeled demo/mock analysis (every field is prefixed `[DEMO MODE]` and the result carries `"demoMode": true`), so the entire project — including the automated test suite — runs and can be demonstrated without any paid API access.

### Architecture summary

```
Client
  -> Express routes (auth / issues / ai)
  -> auth + validation middleware
  -> controllers
  -> services (business logic, DB access, AI calls)
  -> Mongoose models -> MongoDB

Background:
  node-cron worker (every N seconds)
    -> finds issues with analysisStatus = "queued"
    -> calls ai.service.analyzeIssue()
    -> saves the result, sets analysisStatus = "completed" | "failed"
```

## 4. How to run it

```bash
npm install
cp .env.example .env      # set MONGODB_URI and JWT_SECRET
npm run seed               # optional: creates demo user + example issues
npm start                  # runs the API and the background worker together
npm test                   # runs the automated test suite
```

Full setup, environment variable, and API documentation is in `README.md` and `docs/API.md`.

## 5. Non-goal

> DevAssist AI does not attempt to replace professional developers or provide guaranteed bug fixes. It provides an automated first-pass analysis to accelerate investigation.

The project deliberately stays within five features (authentication, issue management, AI issue analysis, background processing, analysis/status tracking) and does not include a frontend framework, payment system, mobile app, or any infrastructure requiring a paid cloud account.
