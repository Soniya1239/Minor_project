# DevOps Documentation: LearnHub

## Pipeline Overview

Code → Pull Request → CI (GitHub Actions) → Review and merge to `main` → Deploy (Render) → Monitor (UptimeRobot)

## CI Pipeline

Defined in `.github/workflows/ci.yml`. It runs on every push and pull request to `main` and `dev`.

| Job | What it does |
|-----|--------------|
| frontend | `npm ci`, lint (oxlint), build (Vite) |
| backend | Starts a MongoDB service and runs the backend tests |
| docker-build | Builds all Docker images with `docker compose build` |

`docker-build` runs only after `frontend` and `backend` pass.

## Branch Protection

`main` is protected. A change can be merged only when:

- it comes through a pull request (no direct pushes)
- the 3 checks pass: `frontend`, `backend`, `docker-build`
- at least 1 teammate has approved it

## Automated Tests

- `backend/tests/integration.test.js`: full flow of authentication, authorization, courses, enrollment and quizzes.
- `backend/tests/devops.test.js`: 5 focused tests (registration, admin role blocked, wrong password, published-only course list, duplicate enrollment). It uses its own temporary database.

Tests need a database named `lt_` followed by 32 hex characters, so a real database is never wiped by accident.

### Run the tests locally

```bash
docker run -d --name testmongo -p 27017:27017 mongo:7
cd backend
npm install
```

PowerShell:

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/lt_0123456789abcdef0123456789abcdef"
npm test
```

## Run with Docker (local)

```bash
docker compose up -d --build
```

- Frontend: http://localhost:8080
- API: http://localhost:5000/api

`docker-compose.yml` is for local use only. Render does not run Docker Compose, so each service is deployed separately there.

## Issues Found by the Pipeline

- Missing closing brace in `backend/scripts/update-thumbnails.js` (caught by lint, fixed).
- Test database name must match `lt_<32 hex characters>` (fixed in the CI settings).

## Deployment (Render)

| Service | URL |
|---------|-----|
| Frontend | https://learnhub-frontend-nkuq.onrender.com |
| Backend API | https://learnhub-api-nkuq.onrender.com/api |
| Health check | https://learnhub-api-nkuq.onrender.com/api/health |

- Both services are hosted on Render and deployed separately.
- Render sits behind a proxy, so the backend sets `app.set('trust proxy', 1)` (PR #5).
- Deploy trigger: Render Auto-Deploy is set to "After CI Checks Pass" on both services, and both are connected to the team repo (Soniya1239/Minor_project). When a pull request is merged into `main` and the GitHub Actions checks pass, Render deploys the backend and the frontend automatically.
- Secrets (such as deploy hooks) are never stored in the repository.

## Monitoring (UptimeRobot)

| Monitor | URL | Check |
|---------|-----|-------|
| LearnHub Backend Health | https://learnhub-api-nkuq.onrender.com/api/health | every 5 minutes |
| LearnHub Frontend | https://learnhub-frontend-nkuq.onrender.com | every 5 minutes |

- The backend health endpoint `GET /api/health` returns `{ "status": "ok" }`.
- An email alert is sent when a monitor goes down.
- Render's free plan sleeps after about 15 minutes without traffic. The 5-minute checks also keep the services awake.

## Pull Requests

| PR | Author | Purpose |
|----|--------|---------|
| #1 | Vaishnavi | CI pipeline |
| #2 | Vaishnavi | DevOps documentation |
| #3 | Vaishnavi | Focused backend tests |
| #4 | Suraj | Health check endpoint |
| #5 | Khan | Express trust proxy fix for Render |
| #6 | Vaishnavi | Finalize DevOps documentation |
| #7 | Vaishnavi | Document the Render deploy trigger |