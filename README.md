# Quiz App Frontend

The frontend for the Quiz App is a Next.js application that provides authentication, student quiz practice, quiz results, and administrative question set and user management interfaces.

## Features

- User registration and login
- Student dashboard and question set browsing
- Quiz practice and result views
- Admin dashboard
- Admin user management
- Admin question set, question, and option management
- Axios API client with JWT authentication
- Next.js rewrites for forwarding `/api` requests to the backend

## Requirements

- Node.js and npm
- The Quiz App backend running locally or a deployed backend URL

## Installation

Install the frontend dependencies:

```bash
npm install
```

Create a development environment file:

```bash
cp .env.development .env.local
```

Set `API_BASE_URL` to the backend URL:

```env
API_BASE_URL=http://localhost:3000
```

The project also includes a production environment example. Set its value to the deployed backend URL before creating a production build:

```env
API_BASE_URL=https://myappquiz-backend.onrender.com
```

`API_BASE_URL` is used by Next.js to rewrite frontend requests from `/api/*` to the backend's `/api/*` routes. Keeping API calls on the `/api` path lets the frontend use the same request paths in development and production.

## Running locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser.

The backend also defaults to port `3000`, so run the frontend and backend on different hosts or configure one of them to use another port when running both locally. If the backend uses another port, set `API_BASE_URL` accordingly.

## Production

Create an optimized production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

Run the ESLint checks:

```bash
npm run lint
```

## Application routes

| Area | Routes |
| --- | --- |
| Public | `/`, `/login`, `/register` |
| General dashboard | `/dashboard` |
| Student | `/student/dashboard`, `/student/question-sets` |
| Student quiz | `/student/question-sets/[slug]`, `/student/question-sets/[slug]/practice`, `/student/question-sets/[slug]/result` |
| Admin | `/admin/dashboard`, `/admin/question-sets`, `/admin/attempts`, `/admin/users` |

## Backend connection

Start the backend separately from the [backend project](../myapp-quiz):

```bash
cd ../myapp-quiz
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

Then start the frontend in another terminal:

```bash
npm run dev
```

The backend API documentation is available at [http://localhost:3000/api-docs](http://localhost:3000/api-docs) when the backend is running.

## Project structure

```text
app/       Next.js App Router pages and layouts
components/ Reusable UI components
hooks/     Client-side hooks
lib/       Shared utilities and Axios configuration
services/  API service modules
public/    Static assets
```

## Learn more

- [Next.js documentation](https://nextjs.org/docs)
- [Next.js App Router documentation](https://nextjs.org/docs/app)
- [Backend README](../myapp-quiz/README.md)
