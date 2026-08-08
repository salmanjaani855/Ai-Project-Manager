# AI Project Manager

JavaScript-only Next.js App Router app that turns client messages into structured project plans (tasks, milestones, estimates, risks), then stores them per user.

## Setup

1. **Install**

   ```bash
   npm install
   ```

2. **Environment**

   Copy `.env.example` to `.env.local` (already present with empty values) and fill in:

   | Variable | Purpose |
   | --- | --- |
   | `MONGODB_URI` | MongoDB connection string (include the database name) |
   | `GEMINI_API_KEY` | Gemini key for `POST /api/generate` |
   | `JWT_SECRET` | Secret for signing session JWTs (`openssl rand -base64 32`) |

   Optional: `GEMINI_MODEL` (defaults to `gemini-2.5-flash`).

3. **Run**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/dashboard` (auth-gated → `/login`).

4. **Other scripts**

   ```bash
   npm run lint
   npm run build
   npm start
   ```

## Auth & route protection

Custom email/password auth (no NextAuth / Auth.js / Clerk):

- Passwords hashed with `bcryptjs`; sessions are JWTs (`jose`) stored in an httpOnly cookie `apm_token` (7-day expiry). Helpers live in `src/lib/auth.js` / `src/lib/auth-jwt.js`.
- `src/proxy.js` (Next.js 16 proxy convention; formerly middleware) verifies the JWT on `/dashboard`, `/projects`, `/new-project`, `/settings` and redirects signed-in users away from `/login` / `/signup`.
- Pages: `/login` and `/signup` call `/api/auth/login` and `/api/auth/signup`; logout uses `/api/auth/logout`.

## API shapes

All JSON errors use `{ "error": "message" }`. Session-scoped routes require a signed-in user (`401` otherwise). Projects are always scoped to `owner === session.user.id`.

### Auth

**`POST /api/auth/signup`** — creates the user and sets the session cookie.

```json
// body
{ "name": "Ada", "email": "ada@example.com", "password": "secret123" }

// 201
{ "user": { "id": "...", "name": "Ada", "email": "ada@example.com", "createdAt": "..." } }
```

**`POST /api/auth/login`**

```json
// body
{ "email": "ada@example.com", "password": "secret123" }

// 200
{ "user": { "id": "...", "name": "Ada", "email": "ada@example.com" } }
```

**`POST /api/auth/logout`** → `{ "ok": true }` (clears the cookie).

**`GET /api/auth/me`** → `{ "user": { "id", "name", "email" } }` or `401`.

**`POST /api/auth/change-password`** (auth required)

```json
// body
{ "currentPassword": "...", "newPassword": "newsecret1" }

// 200
{ "ok": true }
```

### Generate (no DB write)

**`POST /api/generate`** (auth required)

```json
// body
{ "clientMessage": "Client wants a marketing site with blog and CMS..." }

// 200
{
  "plan": {
    "name": "...",
    "tasks": [{ "title": "...", "description": "...", "estimatedHours": 0, "priority": "Medium" }],
    "timeline": { "startDate": null, "endDate": null, "durationDays": 0, "description": "" },
    "milestones": [{ "title": "...", "dueDate": null, "order": 1 }],
    "estimate": {
      "totalHours": 0,
      "hourlyRate": 0,
      "totalCost": 0,
      "currency": "USD",
      "note": "..."
    },
    "priority": "Medium",
    "riskAnalysis": [{ "risk": "...", "severity": "Medium", "mitigation": "..." }]
  }
}
```

### Projects

**`GET /api/projects?search=&status=`** (auth required)

```json
{
  "projects": [
    {
      "id": "...",
      "name": "...",
      "status": "Planning",
      "priority": "Medium",
      "dueDate": null,
      "createdAt": "...",
      "updatedAt": "...",
      "estimate": {},
      "timeline": {},
      "taskCount": 0,
      "completedTasks": 0,
      "progress": 0
    }
  ]
}
```

`status` filter values: `Planning` | `In Progress` | `On Hold` | `Completed`.

**`POST /api/projects`** (auth required) — persist a reviewed plan.

```json
// body (from generate plan + original message)
{
  "name": "...",
  "clientMessage": "...",
  "status": "Planning",
  "priority": "Medium",
  "estimate": {},
  "timeline": {},
  "tasks": [],
  "milestones": [],
  "risks": [],
  "dueDate": null
}

// 201
{ "project": { /* full Project document + virtual progress */ } }
```

Accepts `risks` or `riskAnalysis`. Task statuses: `todo` | `in-progress` | `done`. Priorities/severities: `Low` | `Medium` | `High`.

**`GET /api/projects/:id`** → `{ "project": { ... } }`

**`PATCH /api/projects/:id`** — whitelist fields (`name`, `status`, `priority`, `dueDate`, `estimate`, `timeline`, `tasks`, `milestones`, `risks` / `riskAnalysis`) and optional single-task status flip:

```json
{
  "status": "In Progress",
  "taskUpdate": { "taskId": "...", "status": "done" }
}
```

**`DELETE /api/projects/:id`** → `{ "ok": true, "id": "..." }`

### Dashboard

**`GET /api/dashboard`** (auth required)

```json
{
  "counts": {
    "total": 0,
    "byStatus": { "Planning": 0, "In Progress": 0, "On Hold": 0, "Completed": 0 },
    "totalTasks": 0,
    "completedTasks": 0
  },
  "summaryProjects": [],
  "riskBreakdown": { "Low": 0, "Medium": 0, "High": 0 },
  "monthlySeries": [{ "month": "2026-07", "label": "Jul", "count": 0 }],
  "recentActivity": [],
  "upcomingMilestones": []
}
```

## Project layout

```
src/
  app/                 # App Router pages + API routes
  components/          # SignOutButton, placeholders
  lib/                 # auth (JWT + bcrypt), mongodb, gemini, helpers
  models/              # User, Project (embedded tasks/milestones/risks)
  proxy.js             # JWT cookie gate for protected routes
```

`design/` is owned by a separate UI agent — do not edit it from this foundation track.
