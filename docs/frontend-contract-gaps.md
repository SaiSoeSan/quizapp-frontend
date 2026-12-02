# Frontend / Backend Contract Gaps

This note records mismatches found by comparing the frontend services and routes with the backend route registrations and controller response shapes. API paths are shown without the backend's `/api` prefix.

## Verified gaps

### Multiple-choice regeneration can conflict with recorded answers

The analytics page links low-accuracy questions to AI regeneration. Applying a regenerated candidate through the normal question update route can change its option set, but the backend rejects option changes after answers have been recorded to preserve historical answer integrity. The frontend displays the returned conflict, but the flow cannot apply that candidate to an answered question.

**Recommended backend fix:** keep answer history immutable and add a versioned question/option update path (or equivalent answer snapshot model) if admins must revise answered questions. Until then, keep the conflict response explicit and explain in the UI that a new version or a question with no recorded answers is required.

## Resolved during F11

The admin attempts page previously expected `questionSetStats` and `questionSet` fields, while the backend returns `lessonStats` and `lesson`. The page and mock response now use the lesson-based response contract.

The live backend exposes `/admin/users` and `/admin/users/:id`, but the mock client previously had no handlers for them. The mock now supports listing, creating, reading, updating, and deleting students using the live response shapes.

The old student question-set pages called `/student/stats`, `/student/question-sets`, and legacy attempt paths. The old admin question-set pages called `/admin/question-sets` and related question paths. Those routes were not implemented by the current backend, which uses lesson and attempt resources instead. The frontend pages, services, types, and components were removed after the user approved the cleanup list. No backend compatibility routes are needed unless another client still uses those retired paths.

Removed after approval:

- Routes: `app/student/question-sets/` and `app/admin/question-sets/`
- Admin components: `components/question-sets/` and `components/questions/`
- Student components: `QuestionSetCard.tsx`, `CurrentWeekCard.tsx`, `CompletedWeekCard.tsx`, `CompletedWeeksSection.tsx`, `StudentStatsOverview.tsx`, and `RecentActivitySection.tsx` from `components/student/`
- Services: `services/studentService.ts`, `services/questionSetService.ts`, and `services/questionService.ts`
- Types: `types/student.ts`, `types/questionSets.ts`, and `types/question.ts`

The lesson-based routes, attempt services, and current `types/attempt.ts` remain.

## Resolved during the learning-platform UI refresh

The app now has authenticated student and admin profile screens backed by `GET /auth/me` and `PUT /auth/me`. The backend returns sanitized user data and permits updates only to the current user's name and phone number; the mock API implements the same contract.

## Live integration checks still required

After the backend database and API are available, verify live login for each role; lesson creation, publication, and student visibility; attempt start/resume, answer submission, completion, history, and review; AI chat and authoring failure responses; publish conflict details; analytics totals; and the answered-question regeneration conflict. The mock client cannot verify database behavior, provider credentials, or cross-service deployment configuration.
