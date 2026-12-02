# Quiz App Frontend

The frontend is a Next.js App Router application for students practicing published lessons and admins authoring, publishing, and analyzing them. It can use an in-memory mock API for local UI work or the Node.js backend through a same-origin `/api` rewrite.

## Requirements

- Node.js 20.9 or newer and npm
- The backend and its database configured when using live mode

## Install and run in mock mode

```bash
npm install
cp .env.example .env.local
npm run dev -- --port 3001
```

Open [http://localhost:3001](http://localhost:3001). The example environment selects mock mode, so the backend is not required for lesson authoring, practice, analytics, AI chat, or admin user management.

Mock sign-in accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@demo.quiz` | `Learn123!` |
| Student | `student@demo.quiz` | `Learn123!` |

These are mock-only accounts and do not authenticate against the live backend. Mock data is held in memory and resets when the app process restarts.

## Connect to the live backend

Start the backend separately. Configure its database and environment using the [backend README](../myapp-quiz/README.md) and `.env.example`; make sure its API is reachable before testing live requests.

Set the frontend variables in `.env.local`:

```env
NEXT_PUBLIC_API_MODE=live
NEXT_PUBLIC_API_BASE_URL=/api
API_BASE_URL=http://localhost:3000
```

Restart the Next.js dev server after changing environment variables. `NEXT_PUBLIC_API_MODE` selects the client. `NEXT_PUBLIC_API_BASE_URL` is the browser request base path. `API_BASE_URL` is read by Next.js for forwarding `/api/*` requests to the backend; the backend defaults to port `3000`, so the frontend example above uses port `3001`.

For a deployed backend, set `API_BASE_URL` to its origin in the frontend server/build environment and keep `NEXT_PUBLIC_API_BASE_URL=/api` to use the rewrite. Do not put LLM provider keys or other backend credentials in frontend environment variables: the backend owns those secrets.

## Application routes

| Area | Routes |
| --- | --- |
| Public | `/`, `/login`, `/register`, `/not-allowed` |
| Shared | `/dashboard` |
| Student | `/student/dashboard`, `/student/lessons`, `/student/lessons/[lessonId]`, `/student/attempts`, `/student/attempts/[attemptId]`, `/student/attempts/[attemptId]/result`, `/student/attempts/[attemptId]/review`, `/student/performance`, `/student/practice`, `/student/study-assistant`, `/student/profile` |
| Admin | `/admin/dashboard`, `/admin/lessons`, `/admin/lessons/create`, `/admin/lessons/[lessonId]/edit`, `/admin/lessons/[lessonId]/questions`, `/admin/lessons/[lessonId]/analytics`, `/admin/attempts`, `/admin/users`, `/admin/users/create`, `/admin/users/[id]/edit`, `/admin/study-assistant`, `/admin/profile` |

The authenticated workspace uses a role-aware sidebar. The AI study assistant is available as a full page and a shared floating panel. Both send each message independently; displayed chat history is held only in browser component state and is not included in later requests.

## Screen-to-API overview

API paths below are relative to the configured API base path; the backend mounts them under `/api`.

| Screen or workflow | API paths |
| --- | --- |
| Sign in / registration / profile | `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `PUT /auth/me` |
| Student lesson browse and detail | `GET /lessons`, `GET /lessons/:lessonId` |
| Start, answer, and complete practice | `POST /lessons/:lessonId/attempts`, `GET /attempts/:attemptId`, `POST /attempts/:attemptId/answers`, `POST /attempts/:attemptId/complete` |
| Student attempt history and review | `GET /attempts`, `GET /attempts/:attemptId`, `POST /ai/explain`, `POST /ai/evaluate-answer` |
| Hints and learning support | `POST /ai/hint`, `GET /ai/performance-analysis`, `POST /ai/practice-quiz`, `POST /ai/chat` |
| Admin lesson CRUD and questions | `/admin/lessons`, `/admin/lessons/:lessonId`, `/admin/lessons/:lessonId/questions`, `/admin/questions/:questionId` |
| Admin AI authoring | `POST /admin/lessons/:lessonId/ai/generate-questions`, `POST /admin/lessons/:lessonId/questions/bulk`, `POST /admin/questions/:questionId/ai/regenerate` |
| Publishing and analytics | `POST /admin/lessons/:lessonId/publish`, `POST /admin/lessons/:lessonId/unpublish`, `GET /admin/lessons/:lessonId/analytics` |
| Admin users and attempt overview | `/admin/users`, `/admin/users/:id`, `GET /admin/attempts`, `GET /admin/attempts/stats` |

## Tests and checks

```bash
npm test
npx tsc --noEmit
npm run lint
```

## Project structure

```text
app/          Next.js routes and page-level tests
components/   Shared UI, lesson authoring, attempt runner, and chat components
context/      Authentication and application providers
hooks/        Shared client-side hooks
lib/api/      Mock/live API clients, error mapping, and token handling
services/     Feature-level API services
types/        API and UI data contracts
doc/          Frontend Phase 3 UI specification
docs/         Frontend/backend contract-gap notes
```

## Current limitations

- Mock mode is an in-memory development aid, not a backend substitute; it cannot verify database behavior, provider credentials, or deployment configuration.
- Legacy question-set routes have been removed; lesson-based routes are the supported quiz workflow.
- AI chat is not streamed and does not send prior conversation turns.
- AI practice quizzes are currently generated from performance-analysis weak topics; they are not saved to attempt history.
- AI-generated question candidates are drafts until an admin explicitly saves them.
- Updating a multiple-choice question's options may be rejected by the backend after answers have been recorded, to protect answer history. See [frontend contract gaps](docs/frontend-contract-gaps.md).
- Frontend role guards improve navigation but do not replace backend authentication and authorization.
