# DevOps Documentation: LearnHub

## Pipeline Overview
Code → Push / Pull Request → CI (GitHub Actions) → Merge to main → Deploy (Render) → Monitor

## CI Pipeline (.github/workflows/ci.yml)
Runs on every push and pull request to main and dev.

| Job | What it does |
|-----|--------------|
| frontend | npm ci, lint (oxlint), build (Vite) |
| backend | Starts MongoDB service, runs integration tests |
| docker-build | Builds all Docker images with docker compose |

docker-build runs only after frontend and backend pass.

## How to Run Tests Locally
cd backend
npm install
npm test
(needs TEST_MONGODB_URI = a database named lt_ followed by 32 hex characters)

## How to Run with Docker
docker compose up -d --build
Frontend: http://localhost:8080 | API: http://localhost:5000/api

## Issues Found by the Pipeline
- Missing closing brace in backend/scripts/update-thumbnails.js (found by lint, fixed)
- Test database name must match lt_<32 hex characters> (fixed in CI config)

## Deployment
(to be added: Render)

## Monitoring
(to be added: UptimeRobot)