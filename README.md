## LearnHub

LearnHub is a React/Vite learning management system with an Express and MongoDB API. Students enroll, track lessons and take quizzes; instructors manage their courses and review student progress. Administrators can manage all courses. Lesson bodies and video URLs are returned to enrolled students and course managers only; quiz answers are returned after an attempt.

## Requirements

- Node.js 20.19+ or 22.12+ and npm
- A running MongoDB server (local Community Server or an Atlas deployment)
- PowerShell on Windows; use two terminals for the frontend and API

## Setup and run (PowerShell)

From the project root:

```powershell
npm install
Set-Location backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env`: set `MONGODB_URI` to your database and replace `JWT_SECRET` with a long random secret (at least 32 characters). `CORS_ORIGIN` must match the frontend origin. Do not commit `.env` or production credentials. For local MongoDB, start your MongoDB service and use `mongodb://127.0.0.1:27017/learnhub`. For Atlas, configure database access and network access in Atlas and use its connection string.

Start the API:

```powershell
Set-Location backend
npm run dev
```

In a second terminal from the project root:

```powershell
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173. The frontend uses `http://localhost:5000/api` by default; set `VITE_API_URL` in the root `.env` to change it. Restart Vite after changing environment variables.

## Deploy on Render

The repository includes `render.yaml` for an API web service and a static frontend. The Blueprint pins Node.js 24.21.0, adds the React Router rewrite, creates a free API service, and generates a separate JWT secret on Render. Free web services can spin down when idle.

1. Commit and push the changes you want to deploy. In Render, create a Blueprint from this repository and branch. Review the services and plan before creating them.
2. Supply `MONGODB_URI` for the API. Use an Atlas database intended for this deployment; the currently configured local database is not automatically copied. In Atlas, allow the API service's Render outbound IP ranges and ensure the database user has appropriate access.
3. Set API `CORS_ORIGIN` to the frontend's exact HTTPS origin, without a trailing slash, such as `https://your-frontend.onrender.com`. Set frontend `VITE_API_URL` to the API's HTTPS URL with `/api`, such as `https://your-api.onrender.com/api`. If the generated service URLs are not known during Blueprint creation, enter temporary values, then update both settings after creation. Rebuild the static site after changing `VITE_API_URL`.
4. Check the API's `/api/health` endpoint, open the frontend, refresh a route such as `/login`, and test registration, login, course enrollment, and instructor workflows.

The JWT secret is generated independently on Render and is not the local development secret. Changing it signs out existing sessions. Demo seeding is restricted to development: do not run the development seed against production. Create an administrator with `backend/scripts/create-admin.js` using the deployment's MongoDB connection and a new strong password. Existing accounts and courses remain in their original database unless explicitly migrated.

## Docker & Containerization

LearnHub supports containerized deployment using Docker and Docker Compose. The application is divided into three services: React frontend, Express backend, and MongoDB database.

### Docker Configuration Files

The following files are used to containerize and run the application:

| File | Description |
|---|---|
| `Dockerfile` | Multi-stage Docker build for the React/Vite frontend, served using Nginx. |
| `backend/Dockerfile` | Builds the Node.js and Express backend image. |
| `docker-compose.yml` | Defines and manages the frontend, backend, and MongoDB services. |
| `nginx.conf` | Configures Nginx to serve the frontend, support SPA routing, and provide a health-check endpoint. |


### Prerequisites

- Docker Desktop installed on Windows.
- Docker Compose available through Docker Desktop.
- Docker Desktop running before executing commands.

### Environment Configuration

Create a `.env` file in the project root, in the same directory as `docker-compose.yml`.

Configure the following environment variables:

```env
JWT_SECRET=your-long-random-secret-at-least-32-characters
SEED_PASSWORD=Choose-A-Local-Password-123
```

Use your own development secrets. Do not commit `.env` files or production credentials to the repository.

### Build and Start Containers

Run the following command from the project root:

```powershell
docker compose up -d --build
```

This command builds the frontend and backend Docker images and starts all three services in detached mode.

Check the status of the containers:

```powershell
docker compose ps
```

### Application Access

Once all services are running, access the application using the following URLs:

| Service | URL |
|---|---|
| Frontend | http://localhost:8080 |
| Backend API | http://localhost:5000/api |
| MongoDB | Internal Docker network |

The backend connects to MongoDB using the Docker Compose service name:

```text
mongodb://mongodb:27017/learnhub
```

### Seed Development Data

To populate the database with sample users, courses, lessons, quizzes, and enrollments, execute:

```powershell
docker compose exec backend npm run seed
```

The seed process uses the `SEED_PASSWORD` variable configured in the root `.env` file.

### Useful Docker Commands

**Check container status:**

```powershell
docker compose ps
```

**View logs from all services:**

```powershell
docker compose logs -f
```

**View backend logs:**

```powershell
docker compose logs -f backend
```

**Rebuild and restart the application:**

```powershell
docker compose up -d --build
```

**Stop and remove containers:**

```powershell
docker compose down
```

### Data Persistence

MongoDB uses a named Docker volume to persist database data.

Running `docker compose down` removes the containers and network but preserves the MongoDB volume. Database data remains available when the services are started again.

### Container Architecture

The application uses Docker Compose to orchestrate the frontend, backend, and database services.

- The frontend is exposed on port `8080`.
- The backend API is exposed on port `5000`.
- MongoDB runs internally and is accessed by the backend through the Docker Compose network.
- Nginx serves the production frontend build.

## Development accounts

The optional seed runs only with `NODE_ENV=development`. It creates an admin, two instructors, five students, five courses with lessons and quizzes, and enrollments. It leaves existing records and their passwords unchanged on repeat runs. Set a local password rather than using a committed credential:

```powershell
Set-Location backend
$env:NODE_ENV = 'development'
$env:SEED_PASSWORD = 'Choose-A-Local-Password-123'
npm run seed
Remove-Item Env:SEED_PASSWORD
```

Emails are `admin@learnhub.local`, `instructor1@learnhub.local`, `instructor2@learnhub.local`, and `student1@learnhub.local` through `student5@learnhub.local`. New seed accounts use the supplied password. Use only a separate development database for demo data.

To create an administrator without public registration:

```powershell
Set-Location backend
$env:ADMIN_NAME = 'Administrator'
$env:ADMIN_EMAIL = 'admin@example.com'
$env:ADMIN_PASSWORD = 'Choose-A-Strong-Password-123'
npm run create-admin
Remove-Item Env:ADMIN_PASSWORD
```

Use a unique email. The script refuses an existing account. Avoid storing real credentials in shell history; set secrets through your deployment's secret manager outside local development.

## API

All endpoints are under `/api`; protected endpoints require `Authorization: Bearer <token>`. JSON errors use `{ "message": "..." }`. Authentication returns `{ token, user }` and roles are lowercase.

| Method and path | Access and behavior |
| --- | --- |
| POST /auth/register | Public; `{name,email,password,role}`; role student or instructor, password 8–72 bytes |
| POST /auth/login | Public; `{email,password}` |
| GET /auth/me | Authenticated; current user |
| GET /courses | Public published catalog; optional `q`, `category`, `level` |
| GET /courses/:id | Published course; public curriculum preview, full lessons for enrolled students and owner/admin |
| POST /courses | Instructor/admin; `{title,description,category,level,thumbnail,isPublished,sections}` |
| PUT or PATCH /courses/:id | Owner/admin; update allowed course fields |
| POST /courses/:id/enroll | Student; enroll once in a published course |
| GET /enrollments | Student's enrollments, populated course and progress |
| PUT /enrollments/:id/complete-lesson | Owner student; `{lessonId}` |
| POST /quizzes | Course owner/admin; `{courseId,title,questions:[{text,options,correctIndex}]}`; attaches quiz to course |
| GET /quizzes/:id | Enrolled student or course owner/admin; correct answers omitted |
| GET /quizzes/:id/attempts | Enrolled student; own attempts |
| POST /quizzes/:id/attempt | Enrolled student; `{answers:[optionIndex,...]}`; returns score, total, percentage and per-question results |
| GET /instructor/courses | Instructor's courses or all courses for admin |
| GET /instructor/courses/:id | Course owner/admin including drafts |
| GET /instructor/courses/:id/students | Course owner/admin; roster, progress and best score |

Sections accept `sectionTitle`, `order`, and `lessons`; lessons accept `title`, `content`, `videoUrl`, and `order`. Preserve existing lesson `_id` values when editing to retain progress. Creating another quiz attaches the new quiz to the course; existing attempts remain stored against their original quiz.

## Verification and manual testing

```powershell
# Frontend, from project root
npm run build
npm run lint
# Integration tests erase the randomly named test database before and after running.
Set-Location backend
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/lt_' + [guid]::NewGuid().ToString('N')
npm test
Remove-Item Env:TEST_MONGODB_URI
```

1. Start MongoDB, seed, start both servers, and log in as a seeded student. Browse and enroll in a published course; confirm duplicate enrollment is rejected.
2. Open My Courses, complete a lesson, reload, and confirm progress persists. Take the course quiz and inspect the score and answer review; reload to see attempt history.
3. Log out and log in as an instructor. Create and edit a course with sections and lessons, publish/unpublish it, and create a quiz. Inspect enrolled students and their progress and best score.
4. Log in as another instructor and confirm the first instructor's course cannot be edited or its roster accessed. Log in as admin and verify management access. Public registration must not offer admin.
5. Restart the API and MongoDB and confirm saved courses, enrollment and quiz history remain. Verify invalid credentials, malformed requests and unauthenticated access show appropriate errors.

Do not point the integration test URI at a database containing data you need: the test drops the entire database named in `TEST_MONGODB_URI`.


