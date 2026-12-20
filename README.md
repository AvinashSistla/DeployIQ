# DeployIQ

**AI-powered DevOps deployment monitoring dashboard.** Manage projects, track deployments, inspect timestamped logs, and use Google Gemini to analyse failed deployments with a root cause, suggested fixes and prevention recommendations.

Built with the **MERN** stack (MongoDB, Express, React, Node.js), Vite, JWT authentication and the Google Gemini API.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Application Architecture](#application-architecture)
- [Folder Structure](#folder-structure)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running the App](#running-the-app)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Docker](#docker)
- [Screenshots](#screenshots)
- [Future Improvements](#future-improvements)

---

## Problem Statement

When a deployment fails, engineers often waste valuable time scrolling through large CI/CD logs to find the actual error. Logs are scattered across tools, failures are hard to compare over time, and junior developers may not know where to start debugging.

**DeployIQ** solves this by giving teams one dashboard to:

- Track projects and every deployment across environments.
- Record structured logs with severity and timestamps.
- See deployment health (success rate, failures, running deployments) at a glance.
- Send failed deployment logs to **Google Gemini** and receive a grounded error summary, probable root cause, suggested solutions and prevention steps.

---

## Features

### Authentication & Security
- User registration and login with **bcrypt** password hashing.
- **JWT** authentication with protected API routes and private frontend routes.
- Zod input validation on every write endpoint.
- Ownership checks: users can only read or modify their own projects and deployments.
- Helmet security headers, CORS allow-list and rate limiting.
- Gemini API key stays on the backend — it is never exposed to the browser.
- Auth errors (401) automatically clear the session and return the user to login.

### Projects
- Create, list, view, update and delete projects.
- Fields: name, description, repository URL, owner, timestamps.
- Deleting a project cascades to its deployments.
- Project cards with deployment counts, search and repository links.

### Deployments
- Create deployments under a project with version, environment, status, commit hash.
- List all deployments with filters for status, environment, project and search.
- Dedicated deployment detail page with timeline, duration and status controls.
- Update deployment status: `pending`, `running`, `success`, `failed`.
- Completion time is set automatically when a deployment reaches `success` or `failed`.
- Edit and delete deployments.

### Logs
- Add timestamped log entries with severity (`info`, `warn`, `error`).
- Console-style log viewer with severity filters and counts.
- Quick preview of recent logs on the deployment detail page.
- Failed deployments surface a clear call-to-action to run AI analysis.

### AI Error Analysis (Google Gemini)
- `POST /api/ai/analyze` accepts a `deploymentId` or raw log text.
- Uses the official `@google/genai` SDK with structured JSON output.
- Returns:
  1. **Error summary**
  2. **Probable root cause**
  3. **Suggested solutions**
  4. **Prevention recommendations**
- Gemini is instructed to use only the supplied logs — no fabricated responses.
- If `GEMINI_API_KEY` is missing, the API returns a clear `503` error (and the UI explains how to configure it) instead of faking a result.
- Upstream Gemini errors return a clear `502`/`429` message.

### Dashboard
- Total projects, total deployments, successful, failed and running counts.
- Success-rate ring and deployment status distribution bars.
- Recent deployment activity table and recent projects list.
- Quick actions to create projects/deployments or open AI analysis.

### Frontend UX
- Dark navy SaaS dashboard with purple/blue accents.
- Responsive sidebar navigation with mobile drawer.
- Professional loading, empty and error states with retry buttons.
- API errors displayed clearly on every form and page.
- Client-side form validation with accessible labels and keyboard-friendly modals.

### Backend Quality
- Modular routes, controllers, models, validators and middleware.
- Centralized error handling for validation, cast, duplicate-key, JSON and database errors.
- Clear `503` responses when MongoDB is unavailable.
- Health endpoint with server status, timestamp and database status.
- Environment validation with Zod at startup.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router, Axios, Lucide React, modern CSS |
| Backend | Node.js, Express 5, Mongoose, JWT, bcryptjs, Zod, Helmet, CORS, Morgan, express-rate-limit |
| Database | MongoDB |
| AI | Google Gemini via `@google/genai` |
| Testing | Jest, Supertest, mongodb-memory-server |
| Deployment | Docker, Docker Compose, Nginx |

---

## Application Architecture

```
┌─────────────────────────────┐        HTTPS / JSON        ┌──────────────────────────────┐
│  React SPA (Vite)           │ ─────────────────────────▶ │  Express REST API            │
│  - React Router pages       │   Authorization: Bearer    │  - Routes → Controllers      │
│  - AuthContext + localStorage│      <JWT>                │  - Zod validation middleware │
│  - Axios instance           │ ◀───────────────────────── │  - JWT auth middleware       │
└─────────────────────────────┘                            │  - Ownership checks          │
                                                           └───────────┬──────────┬───────┘
                                                                       │          │
                                                        Mongoose       │          │ @google/genai
                                                                       ▼          ▼
                                                             ┌──────────────┐  ┌──────────────┐
                                                             │  MongoDB     │  │ Google Gemini│
                                                             │  users       │  │ Gemini API   │
                                                             │  projects    │  └──────────────┘
                                                             │  deployments │
                                                             └──────────────┘
```

**Request flow**

1. The React client sends requests through a single Axios instance (`client/src/api/client.js`).
2. A request interceptor attaches the JWT from `localStorage` as `Authorization: Bearer <token>`.
3. Express routes pass through authentication, database availability, validation and controller layers.
4. Controllers query MongoDB through Mongoose and always scope queries by `owner: req.user._id`.
5. AI requests are handled by the backend controller, which calls Gemini and returns structured JSON.
6. Errors flow to the centralized error middleware and are returned as `{ success: false, error: "..." }`.

---

## Folder Structure

```
DeployIQ/
├── client/
│   ├── public/                     # Static public assets
│   ├── src/
│   │   ├── api/client.js           # Axios instance, JWT interceptors, error helper
│   │   ├── components/             # Layout, modals, tables, shared UI
│   │   │   ├── AuthLayout.jsx
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── DeploymentFormModal.jsx
│   │   │   ├── DeploymentTable.jsx
│   │   │   ├── Layout.jsx
│   │   │   ├── ProjectFormModal.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── ui.jsx
│   │   ├── context/AuthContext.jsx # Auth state, login/register/logout
│   │   ├── pages/                  # Login, Register, Dashboard, Projects, Deployments, Logs, AI
│   │   ├── utils/format.js         # Dates, durations, status labels
│   │   ├── App.jsx                 # Routes
│   │   ├── index.css               # Dashboard theme and responsive styles
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js               # Mongoose connection + status helper
│   │   │   └── env.js              # dotenv + Zod environment validation
│   │   ├── controllers/            # auth, project, deployment, dashboard, ai
│   │   ├── middleware/             # auth, validate, requireDB, error
│   │   ├── models/                 # User, Project, Deployment
│   │   ├── routes/                 # auth, project, deployment, dashboard, ai
│   │   ├── utils/                  # ApiError, asyncHandler, jwt
│   │   ├── validators/             # Zod schemas
│   │   ├── app.js                  # Express app configuration
│   │   └── index.js                # Server bootstrap
│   ├── tests/                      # Jest + Supertest suites
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
├── docker-compose.yml
├── .env.example                    # Variables for Docker Compose
├── .gitignore
└── README.md
```

---

## Installation

### Prerequisites
- Node.js 20+ (tested with Node 24)
- npm 10+
- MongoDB 7+ running locally, **or** Docker Desktop

### 1. Clone the repository

```bash
git clone https://github.com/Avinashs-22/DeployIQ.git
cd DeployIQ
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

### 3. Install frontend dependencies

```bash
cd ../client
npm install
```

---

## Environment Variables

### Backend — `server/.env`

Copy the example file and adjust values:

```bash
cd server
cp .env.example .env
```

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/deployiq
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port (default `5000`) |
| `NODE_ENV` | No | `development`, `production` or `test` |
| `MONGODB_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Secret used to sign JWTs — use a long random string |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `BCRYPT_SALT_ROUNDS` | No | Password hashing rounds (default `10`) |
| `CLIENT_URL` | No | Frontend origin allowed by CORS (default `http://localhost:5173`) |
| `GEMINI_API_KEY` | For AI | API key from [Google AI Studio](https://aistudio.google.com/app/apikey). Leave empty to disable AI gracefully. |
| `GEMINI_MODEL` | No | Gemini model name (default `gemini-2.5-flash`) |

### Frontend — `client/.env`

```bash
cd client
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:5000/api
```

If `VITE_API_URL` is omitted, the Vite dev server proxies `/api` to `http://localhost:5000`.

> **Never commit real `.env` files or API keys.** They are excluded by `.gitignore`.

---

## Running the App

### Start MongoDB

- **Local install:** make sure `mongod` is running on `mongodb://localhost:27017`.
- **Docker only for MongoDB:** `docker run -d --name deployiq-mongo -p 27017:27017 mongo:7`

### Start the backend

```bash
cd server
npm run dev      # development with nodemon
# or
npm start        # production-style start
```

The API runs at **http://localhost:5000**. Verify with:

```bash
curl http://localhost:5000/health
```

### Start the frontend

```bash
cd client
npm run dev
```

Open **http://localhost:5173**, register an account and start creating projects and deployments.

> If MongoDB is not running, the API still starts, `/health` reports `database.status: "disconnected"`, and database-backed endpoints return a clear `503` error.

---

## API Documentation

Base URL: `http://localhost:5000`

All API responses follow this shape:

```json
{ "success": true, "data": {} }
```

```json
{ "success": false, "error": "Human-readable error message" }
```

Protected routes require the header:

```
Authorization: Bearer <JWT_TOKEN>
```

### Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` (also `/api/health`) | No | Server status, timestamp, uptime and database status |

```json
{
  "success": true,
  "status": "ok",
  "timestamp": "2026-12-20T10:00:00.000Z",
  "uptime": 42,
  "database": { "status": "connected", "name": "deployiq" }
}
```

### Authentication

| Method | Endpoint | Auth | Body | Description |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | No | `{ name, email, password }` | Create an account, returns JWT + user |
| POST | `/api/auth/login` | No | `{ email, password }` | Login, returns JWT + user |
| GET | `/api/auth/me` | Yes | — | Current authenticated user |

Validation rules: `name` ≥ 2 chars, valid `email`, `password` ≥ 6 chars. Duplicate emails return `409`.

### Projects (all require auth)

| Method | Endpoint | Body | Description |
| --- | --- | --- | --- |
| GET | `/api/projects` | — | List the user's projects with `deploymentCount` |
| POST | `/api/projects` | `{ name, description?, repositoryUrl? }` | Create a project |
| GET | `/api/projects/:id` | — | Get a project with `deploymentCount` |
| PUT | `/api/projects/:id` | Any of `{ name, description, repositoryUrl }` | Update a project |
| DELETE | `/api/projects/:id` | — | Delete project and its deployments |
| GET | `/api/projects/:id/deployments` | — | List deployments for a project |

### Deployments (all require auth)

| Method | Endpoint | Body | Description |
| --- | --- | --- | --- |
| GET | `/api/deployments` | Query: `?project=&status=&environment=` | List the user's deployments |
| POST | `/api/deployments` | `{ project, version, environment?, status?, commitHash?, logs? }` | Create a deployment |
| GET | `/api/deployments/:id` | — | Deployment details with populated project |
| PUT | `/api/deployments/:id` | `{ version?, environment?, status?, commitHash?, startedAt?, completedAt? }` | Update deployment |
| PATCH | `/api/deployments/:id/status` | `{ status }` | Update status (sets/clears `completedAt`) |
| DELETE | `/api/deployments/:id` | — | Delete a deployment |
| GET | `/api/deployments/:id/logs` | — | List logs with timestamps and severity |
| POST | `/api/deployments/:id/logs` | `{ message, severity?, timestamp? }` | Append a log entry |

Enums:
- `status`: `pending` | `running` | `success` | `failed`
- `environment`: `development` | `staging` | `production`
- log `severity`: `info` | `warn` | `error`

### Dashboard

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/dashboard/stats` | Yes | Totals, success rate, status distribution, recent deployments/projects |

### AI Analysis

| Method | Endpoint | Auth | Body | Description |
| --- | --- | --- | --- | --- |
| POST | `/api/ai/analyze` | Yes | `{ deploymentId }` or `{ logs }` | Analyse failure logs with Gemini |

Example request:

```json
{
  "deploymentId": "6754f2c1a8e3d9b1c2d3e4f5"
}
```

Example response:

```json
{
  "success": true,
  "data": {
    "summary": "The build failed because the build script is missing.",
    "rootCause": "package.json does not define a \"build\" script that the pipeline runs.",
    "solutions": [
      "Add a \"build\" script to package.json",
      "Re-run the deployment pipeline"
    ],
    "prevention": [
      "Run npm run build in CI before deploying"
    ],
    "deployment": {
      "id": "6754f2c1a8e3d9b1c2d3e4f5",
      "version": "v1.0.0",
      "environment": "production",
      "status": "failed",
      "project": "DeployIQ API"
    },
    "analysedLogCount": 2,
    "model": "gemini-2.5-flash",
    "generatedAt": "2026-12-20T10:05:00.000Z"
  }
}
```

AI error cases:
- `503` — `GEMINI_API_KEY` is not configured (no fake analysis is returned).
- `404` — deployment does not exist or belongs to another user.
- `400` — no logs provided / deployment has no logs.
- `429` / `502` — Gemini rate limit or upstream failure.

### Status Codes

`200` OK · `201` Created · `400` Validation / malformed ID or JSON · `401` Missing/invalid/expired token or wrong credentials · `404` Resource not found or not owned by user · `409` Duplicate email · `429` Rate limited · `502`/`503` Upstream AI or database unavailable.

---

## Testing

Backend tests use **Jest**, **Supertest** and **mongodb-memory-server** (an isolated in-memory MongoDB — no local database required).

```bash
cd server
npm test
```

Test suites:
- `tests/health.test.js` — health endpoint, 404 routes.
- `tests/auth.test.js` — registration, duplicate email, validation, login, invalid login, auth middleware, expired/invalid tokens, malformed JSON.
- `tests/projects.test.js` — full project CRUD, validation, ownership isolation, cascading delete.
- `tests/deployments.test.js` — deployment CRUD, filters, status transitions, logs, ownership, dashboard stats.
- `tests/ai.test.js` — Gemini analysis with mocked SDK, ownership, validation, upstream failure, unreadable output.
- `tests/aiMissingKey.test.js` — graceful `503` when `GEMINI_API_KEY` is missing.

> The first test run downloads a MongoDB binary for `mongodb-memory-server` into the user cache. Later runs reuse it.

Frontend build check:

```bash
cd client
npm run build
```

---

## Docker

The repository includes a complete Docker setup:

- `server/Dockerfile` — production Node image.
- `client/Dockerfile` — multi-stage Vite build served by Nginx.
- `client/nginx.conf` — SPA fallback and reverse proxy for `/api` and `/health`.
- `docker-compose.yml` — MongoDB, backend API and frontend.

### Run everything

From the repository root:

```bash
# Optional: provide secrets for Compose (copy and edit)
cp .env.example .env

docker compose up --build -d
```

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| API health | http://localhost:5000/health |
| MongoDB | `localhost:27017` (data persisted in `mongo-data` volume) |

### Useful commands

```bash
docker compose logs -f server     # backend logs
docker compose logs -f client     # nginx logs
docker compose ps                 # service status
docker compose down               # stop containers
docker compose down -v            # stop and remove MongoDB data
```

### Notes

- Set `JWT_SECRET` and (optionally) `GEMINI_API_KEY` in the root `.env` file before starting. Without `GEMINI_API_KEY`, all features work except AI analysis, which returns a clear configuration error.
- The frontend image is built with `VITE_API_URL=/api`; Nginx proxies API requests to the `server` container, so the browser only needs access to port `3000`.
- `CLIENT_URL` defaults to `http://localhost:3000` in Compose. Change it if you expose the frontend on a different origin.

---

## Screenshots

> Add screenshots of the running app to `docs/screenshots/` and reference them here.

| Screen | Preview |
| --- | --- |
| Login | `docs/screenshots/login.png` |
| Dashboard | `docs/screenshots/dashboard.png` |
| Projects | `docs/screenshots/projects.png` |
| Deployment details | `docs/screenshots/deployment-details.png` |
| Deployment logs | `docs/screenshots/logs.png` |
| AI error analysis | `docs/screenshots/ai-analysis.png` |

---

## Future Improvements

- Real CI/CD integrations (GitHub Actions, GitLab CI) to ingest deployments and logs automatically.
- Pagination and server-side filtering for large deployment histories.
- Team workspaces, roles and shared project access.
- Deployment log streaming and line-level highlighting.
- Simulated or real deployment runner with build steps.
- Charts for deployment frequency, lead time and failure trends over time.
- Refresh-token rotation and token revocation.
- Email or Slack notifications for failed deployments.
- Exporting AI analysis as Markdown/PDF reports.

---

## License

ISC
