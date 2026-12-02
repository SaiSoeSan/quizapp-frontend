# Task: Frontend for the AI-powered Lesson Quiz Platform (admin and student UI)

## Role

Act as a senior frontend engineer teaching me as you build. For each step, explain the
design decision in a few plain-language sentences.

## Repositories

- Frontend (work here): /Users/saisoesan/Desktop/projects/myapp-quiz-frontend
- Backend (read-only, do not modify): /Users/saisoesan/Desktop/projects/myapp-quiz
  Read the backend only to confirm API contracts (routes, Swagger, spec files).

## Goal

The visual style is modern, friendly, and focused, in the spirit of popular learning and quiz apps
(one question per screen, big tappable answers, a bottom feedback sheet, a slim progress bar,
small rewarding animations). It stays clean: solid colors, one accent, generous space, no
clutter. See "Visual design". Take layout inspiration only; never copy another app's logo,
mascot, exact colors, fonts, sounds, or illustrations.

## Source of truth for API contracts

In priority order:

1. docs/frontend-api-changes.md in the backend repo (if it exists)
2. The backend's Swagger (/api-docs) and route files
3. docs/ai-phase-3-lesson-platform.md in the backend repo (target contracts)
   The backend Phase 3 may be only partly built. For every endpoint, record in Step F0 whether it
   is: Available, Planned (documented but not built), or Undefined (no contract). Never invent
   a contract silently. List every gap in a "Contract gaps" table so the backend can be fixed.

## Mock mode (required)

- A single environment setting chooses `mock` or `live` API mode (use the build tool's
  convention, for example VITE_API_MODE). Default to `mock` until I switch it.
- The real client and the mock client implement the SAME small interface (same method names,
  same return shapes, same thrown error shape). Components never know which one they use.
- The mock returns realistic data matching the documented contracts, simulates latency
  (300-1500 ms, longer for AI calls), keeps state in memory (attempts, answers, lessons),
  and implements the rules that matter for the UI: no correct answers before answering,
  hint limit of 3 per question, one answer per question per attempt (409), drafts invisible
  to students, publish readiness errors.
- A small developer-only panel (hidden in production builds) lets me force the next response
  to be an error (401, 403, 409, 429, 502, 503, 504) so I can see every error state.
- Do not add a mocking library unless I approve it. A hand-written mock client is enough.

## Working agreement

- Step F0 is inspection only. After it, report findings, contract gaps, decisions needed, and a
  file-level plan, then STOP for my approval. After that, STOP after each numbered step.
- Follow the existing frontend stack, folder structure, naming, and styling approach. Do not
  rewrite existing pages that work. Replace old `question-set` terminology and routes as
  part of Step F1 and F2 (the backend renamed QuestionSet to Lesson).
- Do not modify the backend. If the backend needs a change, add it to the contract gaps.
- Ask before adding any new dependency (UI library, router, state library, test library).
  Prefer what is installed.
- Never put real credentials in the frontend. The frontend contains no Anthropic key and
  makes no direct calls to any AI provider. All AI goes through the backend.

## Scope

IN: Steps F1-F11 below.
OUT: backend changes, real-time features, file or video upload, payments, notifications,
classes/courses, leaderboards, streaks, dark mode (unless the existing app has it),
internationalization, native mobile apps, admin views of individual students.

## Visual design (modern, friendly, focused)

### Principles

- Focus: student screens show ONE task at a time and one clear primary action.
- Friendly and confident: rounded shapes, bold titles, encouraging copy, clear feedback.
- Clean: solid colors (no gradients or photographic backgrounds), generous space, one accent
  color, status colors only for correct/incorrect/warning.
- Tactile: buttons and answer tiles feel pressable (hover, pressed, and selected states, plus a
  subtle 2px bottom border on primary controls that collapses when pressed). No blurred or
  large drop shadows. A single soft shadow (0 1px 2px, 6% opacity) is allowed on floating
  elements only (feedback sheet, dialogs, chat panel).
- Rewarding but calm: short, purposeful motion (see "Motion"). Never block the user with animation.
- Mobile-first: most students will use phones. Thumb-reachable primary actions at the bottom.
- Light mode only in this phase, but every color comes from tokens so dark mode can be added.

### Design tokens (define once as CSS variables or the project's theme; no hardcoded colors elsewhere)

```text
Colors
  --bg            #FFFFFF   page background
  --bg-subtle     #F6F7FB   app background behind cards (slightly cool gray)
  --surface       #FFFFFF   cards, tiles, sheets
  --border        #E4E7EF   outlines and dividers
  --border-strong #D0D5E2   hover/pressed outlines, tile bottom border
  --text          #14172B   primary text
  --text-muted    #5B6178   secondary text (meets AA on white)
  --accent        #4F46E5   primary actions, links, progress, selected     (hover #4338CA)
  --accent-soft   #EEF0FF   selected tile background, info banners
  --success       #16A34A   correct      (soft #E8F8EE, text on soft #14532D)
  --danger        #DC2626   incorrect    (soft #FDECEC, text on soft #7F1D1D)
  --warning       #D97706   caution      (soft #FFF4E0, text on soft #78350F)
  --ai            #7C3AED   AI badges and AI-generated content markers (soft #F3EDFF)

Spacing (px)   4  8  12  16  20  24  32  40  56
Radius (px)    12 (inputs, tiles)   16 (cards, sheets)   999 (pills, progress, badges)
Font           system UI stack unless the project already loads a font. If I approve one
               web font, use a clean geometric sans (for example Inter or Nunito).
Type scale     13 caption | 16 body | 18 lead | 20 section title | 24 page title |
               28-36 question text and score numbers (responsive)
Weights        400 body | 600 labels and buttons | 700 titles and numbers (no others)
Line height    1.5 body | 1.25 titles
Control height 48px buttons and inputs (touch-friendly), 56px for the main attempt actions
```

Adjust hex values if the project already has a palette, but keep every role. All text and
status pairs must meet WCAG AA (4.5:1 for body text, 3:1 for large text and UI borders).
Report the contrast check in Step F1.

### Motion (all of it disabled under prefers-reduced-motion)

- Interactions: 120-180ms ease-out for hover, press, and selection.
- Progress bar: animates its fill smoothly (250ms) as the student advances.
- Feedback sheet: slides up from the bottom (200ms) after an answer; correct answers get a brief
  check-icon pop (150ms). Incorrect answers get a gentle 2-step horizontal nudge on the chosen
  tile (no shaking or flashing).
- Result screen: the score number counts up and a score ring draws once (600ms). A light
  confetti burst only when the score is 100% (small, 1 second, skippable, no external
  library unless approved; a few lines of canvas or CSS is enough).
- Skeleton loading is static flat blocks, no shimmer.
- No sound, no haptics, no autoplay.

### Shared components (build once in Step F1, reuse everywhere)

- Button: primary (solid accent, white text, 2px darker bottom border, pressed state moves down
  2px), secondary (white, 1px border, 2px bottom border-strong), quiet (text only), danger.
  Full-width variant for mobile. Loading state shows an inline spinner with the same width.
  Visible 3px focus ring in accent with offset.
- Answer tile: full-width card row, 56px+ high, 12px radius, 1px border plus 2px bottom border.
  Left badge with letter A-D. States: default, hover, selected (accent border, accent-soft
  background), locked, correct (success), incorrect (danger), missed-correct (success outline
  after a wrong answer). Each locked state also shows an icon and the words "Correct" or
  "Incorrect". Entire tile is the tap target.
- Feedback sheet: fixed to the bottom of the attempt screen after submit. Success or danger soft
  background, large icon, headline ("Nice work!" or "Not quite"), the explanation text, and a
  full-width Continue button. Focus moves to the sheet and it is announced with aria-live.
- Progress header: close button (X) with confirm dialog, slim 10px progress bar with pill ends,
  and a small "3 / 10" label.
- Card: surface, 1px border, 16px radius, 16-24px padding.
- Lesson card: title (700), two-line description, a progress pill ("3 of 10 answered" or
  "Not started") when the contract provides it, and one primary action.
- Stat tile: big number (28-36px, 700), label below in muted text; used in results and analytics.
- Badge/pill: neutral, success, danger, warning, accent, and AI variants.
- Alert/banner: soft background, 1px border, icon, text; info, success, warning, error.
- Input, Textarea, Select, Checkbox, Radio, Switch: label above, helper below, error with icon,
  48px height, 12px radius, accent focus ring.
- Tabs: pill-style segmented control on phones, underlined tabs on desktop.
- Empty state: simple line illustration made from inline SVG shapes (no stock art), one
  sentence, one primary action.
- Skeleton, Dialog (centered, trapped focus, Escape closes), Table (stacks to cards on phones),
  Toast (short confirmations only; actionable errors stay inline).
- Chat panel: floating round button (bottom right), opens a sheet on phones and a 380px panel
  on desktop; user messages in accent, assistant messages in surface with border.

### Layout

- Student shell: top bar (56px) with app name, a Lessons / History / Progress nav (bottom tab bar
  on phones, top links on desktop), and an avatar menu with Sign out. Content max width 720px,
  centered, on --bg-subtle.
- Attempt screen: NO normal navigation. Only the progress header, the question, the answers, and
  the bottom action area. This removes distractions during practice.
- Admin shell: left sidebar on desktop (Lessons, Analytics), top bar with menu on phones.
  Content max width 1100px. Lesson page has a header (title, status badge, Publish button) and
  tabs: Details, Questions, AI generator, Analytics.
- Spacing is generous: 24px between sections on phones, 32-40px on desktop.

### Screen guidance (patterns to follow)

- Lessons list (student): friendly greeting line, then lesson cards in a one-column list on
  phones and a two-column grid on desktop. Card shows title, description, progress pill, and
  "Start" or "Continue".
- Lesson detail: 16:9 video with 16px radius, title, description, a sticky bottom primary button
  on phones ("Start practice" or "Continue").
- Attempt runner (Duolingo-style flow): progress header, question text at 24-28px, answer tiles,
  a Hint button (quiet, with "n/3") and a Check button that is disabled until an answer is
  selected. After Check the tiles lock and the feedback sheet slides up. Hints appear as a soft
  accent card above the answers, one per level, stacked.
- Free-text question: large textarea with a character counter, a Check button, then the feedback
  sheet shows the score ring (small), the verdict, feedback, and missing points as a short list.
- Result summary (Quizlet-style): score ring and big percentage, encouraging line based on the
  score band, two stat tiles ("Got it" and "Still learning"), then a list of missed questions
  with a "Review mistakes" primary button and "Practice again" secondary.
- History: simple list rows with lesson title, date, score pill; tap opens the review.
- Attempt review: each question as a card with the student's answer, the correct answer, and
  the explanation; wrong ones listed first with a danger accent bar on the left edge.
- Progress/analysis page: summary card, then weak topics (warning-colored bars, "Practice this
  topic" button on each) and strong topics (success-colored bars). Bars are plain divs, no chart
  library.
- Practice quiz: same runner as an attempt, with a persistent "Practice only. Not saved to your
  history." pill in the header.
- Admin lessons list: table on desktop with status badge, question count, and updated date;
  cards on phones. Primary "New lesson" button top right.
- Question manager: compact rows with a type badge, an "AI" badge for AI-sourced questions, and
  inline Edit/Delete as quiet buttons. A sticky "Add question" and "Generate with AI" pair.
- AI generator: controls in a single card, drafts as stacked cards each marked "AI draft, review
  before saving" with the AI color accent on the left edge; a sticky bottom bar shows
  "3 selected" and the Save button.
- Analytics: stat tiles on top (started, completed, average score), then a sortable question
  table with accuracy bars; most-missed rows tinted with the warning soft color.

### Copy and tone

- Short, warm, and plain. Examples: "Nice work!", "Not quite. Here's why:", "Keep going, 3 to
  go", "Your analysis unlocks after 10 answers".
- Never shame wrong answers. Never use exclamation marks on errors.
- Error text says what happened and what to do next.

### Do not

- No gradients, background photos, stock illustrations, mascots, emoji as icons, or sounds.
- No more than one accent color. Purple (--ai) is reserved for AI markers only.
- No red/green status without an icon and a text label.
- No heavy shadows, glassmorphism, or parallax.
- Do not copy another product's brand assets, colors, fonts, or wording.
- Do not add a UI kit, icon library, animation library, or web font without asking. Reuse the
  project's existing ones and theme them with the tokens.

## Design principles (new code only)

Practical, not ceremonial. Do not refactor untouched code to satisfy these.

- S: pages compose components; components render; hooks hold UI state and orchestration;
  the API module does I/O; pure helpers (YouTube URL parsing, error-to-message mapping,
  form validation, score formatting) live in small pure functions with unit tests.
- O: adding a screen or endpoint means adding files; error-to-message mapping is a lookup
  table, not a growing if/else chain.
- L: the mock client and real client honor the same contract (shapes and error types).
- I: components and hooks receive only the API functions they use, not the whole client.
- D: the API client is provided through one place (context or module entry) chosen by the
  environment setting. Components do not import the real client or the mock directly.
- No over-engineering: no global state library unless the project already has one and the
  step needs it; no abstract base components; match the project's module style.

## Security and UX rules (apply to every screen)

- Role-based routing (redirect admins and students to their own area) is a convenience, not
  security. The backend enforces authorization. Still hide actions the user cannot use.
- Token handling: follow the existing approach and report its risks in Step F0. Never log,
  display, or put tokens in URLs. On 401 clear the session and redirect to login with a
  short message. On 403 show a "not allowed" screen.
- Render ALL server and AI text as plain text. Never use raw HTML injection
  (dangerouslySetInnerHTML, v-html, innerHTML). Preserve line breaks with CSS only.
- Never show correct answers, explanations, or reference answers on a student screen before
  the backend returns them. Do not try to infer or store them client-side.
- YouTube videos: parse the URL with a pure helper that accepts only youtube.com/watch?v=,
  youtu.be/, and youtube.com/embed/ forms with a valid 11-character id, and embed via
  `https://www.youtube-nocookie.com/embed/<id>`. If the URL is invalid, show a plain link
  or "video unavailable". Never place an arbitrary URL in an iframe src.
- AI calls are slow and cost money: disable the triggering button while a request is in
  flight (no double submits), show a clear loading state with elapsed-time text, and let the
  user retry after failures.
- Client-side validation mirrors backend limits for fast feedback, but the backend remains
  the authority. Show backend validation errors returned in `errors[]` next to the fields.
- Accessibility: all inputs labeled, keyboard-operable flows, visible focus, `aria-live` for
  feedback and errors, and correct/incorrect never conveyed by color alone (add icon + text).
- Responsive and mobile-first: students will often use phones.

## Standard error messages (one lookup table, with tests)

| Status    | Meaning                     | Message to the user                                    | Behavior                   |
| --------- | --------------------------- | ------------------------------------------------------ | -------------------------- |
| 400 / 422 | Validation                  | Show field errors from `errors[]`                      | Keep form values           |
| 401       | Not signed in / expired     | "Please sign in again."                                | Clear session, go to login |
| 403       | Wrong role                  | "You don't have access to this page."                  | Show not-allowed screen    |
| 404       | Not found / not yours       | "We couldn't find that."                               | Link back to a safe page   |
| 409       | Conflict / invalid state    | Show the backend message                               | Refresh the affected data  |
| 429       | Rate limited                | "You're going fast. Try again in a moment."            | Disable action briefly     |
| 502       | AI failed or invalid output | "The AI couldn't produce a valid response. Try again." | Keep Retry button          |
| 503       | AI not configured or busy   | "The AI feature is unavailable right now."             | Hide or disable AI actions |
| 504       | AI timeout                  | "That took too long. Please try again."                | Retry button               |
| network   | No response                 | "Can't reach the server."                              | Retry button               |

Use the backend `message` when present and safe; never show stack traces or raw payloads.

## Roles and screens

| Area    | Screen                                        | Role    |
| ------- | --------------------------------------------- | ------- |
| Auth    | Login, Register                               | Public  |
| Student | Lessons list                                  | Student |
| Student | Lesson detail (video, Start or Continue)      | Student |
| Student | Attempt runner (practice)                     | Student |
| Student | Attempt result summary                        | Student |
| Student | History list, Attempt review                  | Student |
| Student | Performance analysis, Practice quiz           | Student |
| Admin   | Lessons list (draft and published)            | Admin   |
| Admin   | Lesson create and edit                        | Admin   |
| Admin   | Question manager (manual add, edit, delete)   | Admin   |
| Admin   | AI question generator (draft review and save) | Admin   |
| Admin   | Publish panel with readiness problems         | Admin   |
| Admin   | Lesson analytics                              | Admin   |
| Both    | AI chat assistant (floating panel)            | Both    |

## Key screen sketches (layouts are guidance, adapt to the existing design)

Attempt runner (student, one question at a time):

```text
+----------------------------------------------+
| JavaScript Fundamentals          3 of 10     |
| [=========>-------------------]              |
|                                              |
| Which keyword declares a variable that can   |
| be reassigned?                               |
|                                              |
|  ( ) const   ( ) let   ( ) class   ( ) import|
|                                              |
| [ Hint (0/3 used) ]            [ Submit ]    |
|                                              |
| Hint: Think about which keyword allows...    |
+----------------------------------------------+
After submit (options locked):
| [x] const  -> your answer: Incorrect         |
| [v] let    -> Correct answer                 |
| Explanation: const declares a variable that  |
| cannot be reassigned...                      |
|                                  [ Next ]    |
+----------------------------------------------+
```

Admin AI generator:

```text
[Lesson: JavaScript Fundamentals]
Questions: [5]  Difficulty: [beginner v]  Type: [multiple choice v]   [ Generate ]

Drafts (not saved yet):
[x] 1. Which keyword...        [Edit] [Discard]
    a) const  b) let (correct)  c) class  d) import
    Explanation: ...
[x] 2. ...
                                  [ Save selected as questions ]
```

## Step F0: Investigate (no edits)

Read package.json, the build config, entry files, router, pages/components, existing API
module and config, auth handling, styles/UI library, tests, README, and .env files (do not
print secrets; report only variable names). Also read the backend's routes, Swagger, and
the spec files named above (read-only). Report:

1. Frontend stack: framework, build tool, router, state approach, UI/CSS library, test setup,
   module style, folder structure, naming conventions.
2. Existing pages and routes, and which ones use old `question-set` terms.
3. API configuration: base URL, how the token is stored and attached, how errors are handled.
4. Backend status per endpoint: Available / Planned / Undefined, and the exact route, method,
   request, response, and roles. This is the Contract gaps table.
5. Conflicts between this spec and existing conventions.
6. Decisions needed from me, each with a recommendation: UI library (reuse what exists),
   test library if none, token storage approach, folder layout for features.
   Then propose a file-level plan and the order of work. Ask me to confirm the mock-first approach.

## Step F1: Foundation [Concept: app architecture]

- API layer: one module interface with a real client and a mock client (see Mock mode).
  The real client reads the base URL from env, attaches the token, parses JSON, and converts
  every failure into one `ApiError { status, code, message, errors[] }`.
- Auth: login, register, logout, current user and role (from the response or decoded
  token, whichever the backend provides; never trust the decoded token for security).
- Routing: public, student, and admin route groups with guards; redirects after login by
  role; not-allowed and not-found pages.
- Layout: top navigation per role, page container, loading, empty, and error components,
  toast or inline alert system, form field components with error display.
- The error-to-message lookup (table above) and its unit tests.
- Mock mode, the developer error-injection panel, and seed data (two lessons, one draft,
  one published with 5 questions including one free-text question, an admin and a student).
- Update old `question-set` names to `lesson` in routes and labels.
  Acceptance: I can log in as admin or student (mock) and see the right empty home screen.

## Step F2: Student lessons [Concept: data fetching and display]

- Lessons list from the published lessons endpoint: cards with title, short description, and
  a "Continue" badge if an in-progress attempt exists (if the contract supports it; otherwise
  skip the badge and note it).
- Lesson detail: title, description, embedded video (safe helper), and a primary button:
  "Start practice" or "Continue" (the start endpoint resumes an in-progress attempt).
- Handle: empty list, loading, error, draft lesson (404), video unavailable.
  Acceptance: I can open a lesson, watch the video, and start an attempt.

## Step F3: Attempt runner [Concept: stateful UI and instant feedback]

- Fetch the attempt and lesson questions. Resume at the first unanswered question using the
  attempt's recorded answers.
- Multiple choice: radio options, Submit button, double-submit protection. After submit show
  correctness (icon + text), the correct option, and the explanation returned by the backend,
  with `explanationStatus` handling: `ok` and `stored` show the text; `unavailable` shows
  "Explanation unavailable right now" and the answer is still saved.
- Free text: textarea (1-2000 chars, with a counter), Submit, then show the returned score,
  verdict, feedback, and missing points if the contract provides them. If evaluation is
  unavailable, show "We saved your answer. Feedback is unavailable" and a "Try feedback
  again" button that calls the evaluation endpoint as documented.
- Hints: button shows "Hint (n/3 used)". Each click requests the next level (1 to 3). Show the
  hints received so far for this question. Disable after 3 or after the question is answered.
  Handle the backend's limit response without crashing.
- Progress bar from `progress.answered / total`. Next question button; on the last question a
  "Finish" button calls complete.
- Handle 409 on answer (already answered): refresh attempt state and move on.
- Leaving the page mid-attempt keeps the attempt `in_progress`; coming back resumes it.
  Acceptance: I can complete an attempt with hints, wrong answers, a free-text answer, and see
  feedback for each, including forced error states from the dev panel.

## Step F4: Result, history, and review [Concept: derived views]

- Result summary after completion: score, correct count, a per-question list, and buttons:
  "Review mistakes", "Practice again" (starts or resumes via the start endpoint), "Back to lessons".
- History list: paginated (default 20, max 50) with lesson title, date, score, status.
- Attempt review: each question with the student's answer, correct answer, and explanation.
  An "Explain this answer" button (calls the explain endpoint) for answered questions whose
  explanation is missing or unavailable.
  Acceptance: I can see past attempts and review mistakes.

## Step F5: Weak-topic analysis and practice quiz [Concept: AI-assisted learning UI]

- Performance page: calls the analysis endpoint. States: loading; `insufficient_data` ("Answer
  at least 10 questions to unlock your analysis" with a progress hint using `answered` and
  `minimumAnswers`); success with summary, weak topics, strong topics (accuracy as a
  percentage and a simple bar), and recommendations; error states.
- Practice quiz: each weak topic has a "Practice this topic" button. Only topics from the
  weak list may be offered. The request uses the topic and a question count (1-10).
- Practice quiz runner: the response contains the correct answers, so feedback is local and
  instant. Show a clear label: "Practice only. These answers are not saved to your history."
  A final summary shows how many were correct.
  Acceptance: With seeded mock data I can see the analysis and complete a practice quiz.

## Step F6: Admin lessons [Concept: forms and CRUD]

- Admin lessons list with status filter (all, draft, published), status badges, and actions.
- Create and edit form: title (required), description, video URL (validated with the YouTube
  helper, optional), topic (optional), default difficulty (optional). Show backend field errors.
- Delete with a confirmation dialog; handle 409 (cannot delete: has answered questions).
- Publish and Unpublish buttons are wired in Step F9; show the status badge here.
  Acceptance: I can create, edit, and delete lessons.

## Step F7: Question manager [Concept: complex forms]

- Question list for a lesson (ordered by position) showing type, text, source badge
  (manual or AI), and difficulty.
- Manual add and edit: multiple choice (question text, exactly 4 options, choose exactly one
  correct, optional explanation) and free text (question text, reference answer, optional
  explanation). Client checks: 4 non-empty unique options, one correct, lengths. Show backend
  errors too.
- Delete question with confirmation (handle 409).
- If the lesson is published, show a banner "Unpublish to edit questions" and disable
  editing; handle 409 from the backend the same way.
  Acceptance: I can build a lesson by hand with both question types.

## Step F8: AI question authoring [Concept: human-in-the-loop AI]

- Generator panel for a lesson: number of questions (1-20), difficulty (default from the
  lesson), question type. The "Generate" button calls the generate endpoint. Show a loading
  state with elapsed time (AI can take up to ~30 seconds).
- Drafts list (client state only, not saved): each draft is editable inline (question,
  options, correct answer, explanation) using the same form validation as manual questions,
  selectable with a checkbox, and discardable.
- "Save selected" calls the bulk save endpoint with `source: "ai"` and the edited drafts. On
  success show how many were created and refresh the question list. On failure keep the drafts
  and show the errors. If the lesson is published, explain that it must be unpublished first.
- Regenerate a stored question: a button on each question calls the regenerate endpoint with a
  reason (unclear, too_easy, too_hard, incorrect, other) and optional feedback (max 300). Show
  the candidate next to the current question; "Use this" updates the question through the
  normal update call, "Discard" closes it.
- Label AI content as "AI-generated. Review before saving." Nothing from AI is saved without
  the admin pressing Save.
  Acceptance: I can generate, edit, discard, and save AI drafts, and regenerate a weak question.

## Step F9: Publish workflow and analytics [Concept: state-driven UI]

- Publish panel on the lesson page: a readiness summary. Pressing Publish calls the endpoint;
  on 409 show the list of specific problems (question and message) with links to the
  affected questions. Unpublish is always available for published lessons.
- Analytics page: attempts started and completed, average score, per-question accuracy table
  (sortable, most-missed highlighted), and option distribution as simple horizontal bars (no
  chart library unless one is already installed). Show only aggregates; no student data.
- Link from a low-accuracy question to its regenerate action (Step F8).
  Acceptance: I can publish a ready lesson, see why an unready one fails, and read analytics.

## Step F10: AI chat assistant [Concept: conversational UI]

- A floating chat panel available to both roles. The user types a message (1-4000 chars); the
  backend returns a single reply (no streaming). Keep the conversation in component state only.
  Show typing and error states and a "Clear chat" button.
- Each request sends only the latest message unless the backend contract supports history;
  note this limitation in the panel ("Each question is answered on its own") if so.
- Render replies as plain text.
  Acceptance: I can chat and see error states.

## Step F11: Polish, docs, and handoff [Concept: delivery]

- Empty, loading, and error states on every screen. Responsive checks at phone and desktop
  widths. Keyboard and screen-reader pass on the attempt runner and forms.
- Remove unused code from the old question-set UI after I approve the list.
- Update README: setup, env variables (names only), how to switch mock and live mode, how to
  log in as the seeded admin and student in mock mode, test command, folder overview.
- Produce docs/frontend-contract-gaps.md listing every gap found, with a recommended backend
  fix, so the backend can be completed.
- Final report: files created/modified/deleted; screen-to-endpoint map; how to run in mock and
  live mode; example walk-through for each role; known limitations; what to verify once the
  real backend is ready.

## Tests (alongside each step; use the existing test framework; no real network calls)

If no test framework exists, tell me and recommend one before adding it.

- Pure helpers: YouTube URL parser (valid forms, invalid hosts, scripts, bad ids), error-to-message
  lookup, form validators (4 unique options, one correct, length limits), score and percentage
  formatting.
- API layer: the real client turns each failure type into an ApiError with the right status; the
  mock and real clients expose the same method names (a contract test).
- Route guards: logged-out users go to login; students cannot open admin routes; admins cannot
  open student attempt routes.
- Attempt runner: correct answer is not visible before submission; submit disabled while loading
  and after answering; feedback shows icon + text; `explanationStatus: unavailable` still allows
  continuing; 409 refreshes state; hint button counts to 3 then disables; free-text retry feedback.
- Practice quiz: shows the "not saved" label and never calls a save endpoint.
- Admin forms: invalid question blocked client-side; backend `errors[]` appear next to fields;
  published lesson disables editing; AI drafts are not sent until Save is pressed; edited drafts
  (not the original AI output) are what gets saved.
- XSS safety: a server or AI string containing `<script>` and `<img onerror=...>` renders as
  visible text and creates no element.
- Error states: each row of the standard error table produces the expected message and behavior.

## Final deliverables

1. Working UI in mock mode and in live mode.
2. docs/frontend-contract-gaps.md.
3. Updated README.
4. Final report (see Step F11).

## Teaching notes (a few sentences each, at the point of introduction)

Why the UI never decides correctness. Why role-based routing is not security. Why the mock and
real clients share one contract. Why AI text is rendered as plain text. Why AI buttons are
disabled during a request. Why AI drafts live in client state until the admin saves them.
