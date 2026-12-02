import { beforeEach, describe, expect, it } from "vitest";
import type { LoginResponse } from "@/types/auth";
import type { ProfileResponse } from "@/types/auth";
import type { AllAttemptsResponse } from "@/types/attempt";
import { ApiError } from "./errors";
import {
  createMockApiClient,
  forceNextMockAiEvaluationFailure,
  forceNextMockError,
  resetMockApi,
} from "./mockApiClient";
import { createRealApiClient } from "./realApiClient";
import { tokenStorage } from "./tokenStorage";

const signIn = async (
  mock: ReturnType<typeof createMockApiClient>,
  email: string,
) => {
  const response = await mock.post<LoginResponse>("/auth/login", {
    email,
    password: "Learn123!",
  });
  tokenStorage.setSession(response.data.token, response.data.user);
  return response;
};

describe("mock API client", () => {
  beforeEach(() => {
    resetMockApi();
    tokenStorage.clear();
    sessionStorage.clear();
  });

  it("matches the real client's HTTP interface and returns seeded role sessions", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    const real = createRealApiClient();

    expect(Object.keys(mock).sort()).toEqual(Object.keys(real).sort());

    const response = await mock.post<LoginResponse>("/auth/login", {
      email: "student@demo.quiz",
      password: "Learn123!",
    });

    expect(response.status).toBe(200);
    expect(response.data.user.role).toBe("student");
    expect(response.data.token).toBeTruthy();
  });

  it("registers students and supports one-shot injected API errors", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    const registration = await mock.post<LoginResponse>("/auth/register", {
      firstName: "Riley",
      lastName: "Learner",
      email: "riley@example.test",
      password: "Learn123!",
    });
    expect(registration.data.user.role).toBe("student");
    tokenStorage.setSession(registration.data.token, registration.data.user);

    forceNextMockError(503);
    await expect(mock.get("/lessons")).rejects.toMatchObject({ status: 503 });
    await expect(mock.get("/lessons")).resolves.toMatchObject({ status: 200 });
  });

  it("reads and updates the signed-in user's profile without exposing credentials", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");

    const before = await mock.get<ProfileResponse>("/auth/me");
    expect(before.data.user).toMatchObject({
      firstName: "Taylor",
      lastName: "Student",
      role: "student",
    });
    expect(before.data.user).not.toHaveProperty("password");

    const updated = await mock.put<ProfileResponse>("/auth/me", {
      firstName: "Riley",
      phone: "555-0123",
    });
    expect(updated.data.user).toMatchObject({
      firstName: "Riley",
      lastName: "Student",
      phone: "555-0123",
    });
    expect(updated.data.user).not.toHaveProperty("password");
    await expect(mock.put("/auth/me", { role: "admin" })).rejects.toMatchObject({
      status: 400,
    });
  });

  it("restores a seeded mock session from its token after the in-memory state resets", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");
    resetMockApi();

    const lessons = await mock.get<{ data: { lessons: Array<{ id: number }> } }>(
      "/lessons",
    );
    expect(lessons.data.data.lessons.map((lesson) => lesson.id)).toEqual([1]);
  });

  it("hides drafts and correct answers until an answer is submitted", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");

    const list = await mock.get<{
      data: { lessons: Array<{ id: number }> };
    }>("/lessons");
    expect(list.data.data.lessons.map((lesson) => lesson.id)).toEqual([1]);

    const detail = await mock.get<{
      data: {
        questions: Array<{
          questionType: string;
          options: Array<Record<string, unknown>>;
        }>;
      };
    }>("/lessons/1");
    expect(detail.data.data.questions).toHaveLength(5);
    expect(
      detail.data.data.questions.some(
        (question) => question.questionType === "free_text",
      ),
    ).toBe(true);
    expect(
      detail.data.data.questions.flatMap((question) => question.options),
    ).not.toContainEqual(expect.objectContaining({ isCorrect: expect.anything() }));
    expect(detail.data.data.questions[0].options[0]).toHaveProperty(
      "optionText",
    );
  });

  it("enforces single answers, hint limits, and publish readiness", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");
    const started = await mock.post<{
      data: { attempt: { id: number } };
    }>("/lessons/1/attempts");
    const attemptId = started.data.data.attempt.id;

    await mock.post(`/attempts/${attemptId}/answers`, {
      questionId: 101,
      selectedOptionId: 1002,
    });

    await expect(
      mock.post(`/attempts/${attemptId}/answers`, {
        questionId: 101,
        selectedOptionId: 1002,
      }),
    ).rejects.toMatchObject({ status: 409 });

    for (let hintLevel = 1; hintLevel <= 3; hintLevel++) {
      await mock.post("/ai/hint", { attemptId, questionId: 102, hintLevel });
    }
    await expect(
      mock.post("/ai/hint", { attemptId, questionId: 102, hintLevel: 1 }),
    ).rejects.toMatchObject({ status: 429 });

    await signIn(mock, "admin@demo.quiz");
    const adminLessons = await mock.get<{
      success: true;
      lessons: Array<{ status: string }>;
    }>("/admin/lessons");
    expect(adminLessons.data.lessons.map((lesson) => lesson.status)).toEqual([
      "published",
      "draft",
    ]);
    await expect(
      mock.post("/admin/lessons/2/publish"),
    ).rejects.toBeInstanceOf(ApiError);
    await expect(
      mock.post("/admin/lessons/2/publish"),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("returns lesson-based admin attempt statistics", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");
    const started = await mock.post<{
      data: { attempt: { id: number } };
    }>("/lessons/1/attempts");
    const attemptId = started.data.data.attempt.id;

    for (const [questionId, selectedOptionId] of [
      [101, 1002],
      [102, 1007],
      [103, 1010],
      [104, 1015],
    ]) {
      await mock.post(`/attempts/${attemptId}/answers`, {
        questionId,
        selectedOptionId,
      });
    }
    await mock.post(`/attempts/${attemptId}/answers`, {
      questionId: 105,
      freeTextAnswer: "A reusable block of code that accepts inputs.",
    });
    await mock.post(`/attempts/${attemptId}/complete`);

    await signIn(mock, "admin@demo.quiz");
    const response = await mock.get<AllAttemptsResponse>("/admin/attempts");

    expect(response.data).toMatchObject({
      success: true,
      total: 1,
      attempts: [
        {
          lessonId: 1,
          isSubmitted: true,
          lesson: { id: 1, title: "JavaScript Fundamentals" },
        },
      ],
      lessonStats: [
        {
          lessonId: 1,
          totalAttempts: 1,
          totalQuestions: 5,
          lesson: { id: 1, title: "JavaScript Fundamentals" },
        },
      ],
    });
  });

  it("supports the admin student-management API contract in mock mode", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "admin@demo.quiz");

    await expect(mock.delete("/admin/users/2")).rejects.toMatchObject({
      status: 403,
    });

    const initialUsers = await mock.get<{
      users: Array<{ id: number; email: string }>;
      total: number;
    }>("/admin/users");
    expect(initialUsers.data.users).toContainEqual(
      expect.objectContaining({ id: 1, email: "student@demo.quiz" }),
    );

    const created = await mock.post<{
      user: { id: number; email: string; role: string };
    }>("/admin/users", {
      firstName: "Riley",
      lastName: "Learner",
      email: "riley@example.test",
      password: "Learn123!",
      phone: "555-0100",
    });
    expect(created.data.user).toMatchObject({
      email: "riley@example.test",
      role: "student",
    });
    expect(created.data.user).not.toHaveProperty("password");

    const userId = created.data.user.id;
    await mock.put(`/admin/users/${userId}`, {
      firstName: "Riley Updated",
    });
    const updated = await mock.get<{
      user: { firstName: string };
    }>(`/admin/users/${userId}`);
    expect(updated.data.user.firstName).toBe("Riley Updated");

    await mock.delete(`/admin/users/${userId}`);
    await expect(mock.get(`/admin/users/${userId}`)).rejects.toMatchObject({
      status: 404,
    });
    await expect(signIn(mock, "riley@example.test")).rejects.toMatchObject({
      status: 401,
    });
  });

  it("supports admin lesson CRUD responses and blocks deletion after answers", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");
    const started = await mock.post<{
      data: { attempt: { id: number } };
    }>("/lessons/1/attempts");
    await mock.post(`/attempts/${started.data.data.attempt.id}/answers`, {
      questionId: 101,
      selectedOptionId: 1002,
    });

    await signIn(mock, "admin@demo.quiz");
    const created = await mock.post<{
      success: true;
      lesson: { id: number; status: string; title: string };
    }>("/admin/lessons", {
      title: "TypeScript Basics",
      description: "A draft lesson.",
      topic: "TypeScript",
      defaultDifficulty: "beginner",
    });
    expect(created.data.lesson).toMatchObject({
      title: "TypeScript Basics",
      status: "draft",
    });

    const updated = await mock.put<{
      success: true;
      lesson: { title: string };
    }>(`/admin/lessons/${created.data.lesson.id}`, {
      title: "TypeScript Fundamentals",
    });
    expect(updated.data.lesson.title).toBe("TypeScript Fundamentals");

    await expect(mock.delete("/admin/lessons/1")).rejects.toMatchObject({
      status: 409,
    });
    await mock.delete(`/admin/lessons/${created.data.lesson.id}`);
  });

  it("supports manual question CRUD and enforces published and answered guards", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "admin@demo.quiz");

    const empty = await mock.get<{
      success: true;
      questions: Array<{ id: number }>;
    }>("/admin/lessons/2/questions");
    expect(empty.data.questions).toEqual([]);

    const questionInput = {
      questionText: "Which keyword allows reassignment?",
      questionType: "multiple_choice",
      explanation: "let can be reassigned.",
      referenceAnswer: null,
      difficulty: "beginner",
      options: [
        { optionText: "const", isCorrect: false },
        { optionText: "let", isCorrect: true },
        { optionText: "class", isCorrect: false },
        { optionText: "import", isCorrect: false },
      ],
    };
    const created = await mock.post<{
      success: true;
      question: {
        id: number;
        source: string;
        position: number;
        options: Array<{ optionText: string; isCorrect: boolean }>;
      };
    }>("/admin/lessons/2/questions", questionInput);
    expect(created.data.question).toMatchObject({
      source: "manual",
      position: 1,
    });
    expect(
      created.data.question.options.map(({ optionText, isCorrect }) => ({
        optionText,
        isCorrect,
      })),
    ).toEqual([
      { optionText: "const", isCorrect: false },
      { optionText: "let", isCorrect: true },
      { optionText: "class", isCorrect: false },
      { optionText: "import", isCorrect: false },
    ]);

    const updated = await mock.put<{
      success: true;
      question: {
        questionText: string;
        options: Array<{ optionText: string; isCorrect: boolean }>;
      };
    }>(
      `/admin/lessons/2/questions/${created.data.question.id}`,
      {
        questionText: "Updated question text?",
        questionType: "multiple_choice",
        explanation: "let can be reassigned.",
        referenceAnswer: null,
        difficulty: "beginner",
      },
    );
    expect(updated.data.question.questionText).toBe("Updated question text?");
    expect(updated.data.question.options[1]).toMatchObject({
      optionText: "let",
      isCorrect: true,
    });
    await mock.delete(
      `/admin/lessons/2/questions/${created.data.question.id}`,
    );

    await expect(
      mock.post("/admin/lessons/1/questions", questionInput),
    ).rejects.toMatchObject({ status: 409 });

    await signIn(mock, "student@demo.quiz");
    const started = await mock.post<{
      data: { attempt: { id: number } };
    }>("/lessons/1/attempts");
    await mock.post(`/attempts/${started.data.data.attempt.id}/answers`, {
      questionId: 101,
      selectedOptionId: 1002,
    });
    await signIn(mock, "admin@demo.quiz");
    await mock.post("/admin/lessons/1/unpublish");
    await expect(
      mock.delete("/admin/lessons/1/questions/101"),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("supports draft-only AI generation, reviewed bulk saving, and regeneration candidates", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "admin@demo.quiz");

    const generated = await mock.post<{
      success: true;
      data: {
        lessonId: number;
        difficulty: string;
        questions: Array<{
          questionType: string;
          question: string;
          options: string[];
          correctAnswer: string;
          explanation: string;
        }>;
      };
    }>("/admin/lessons/2/ai/generate-questions", {
      numberOfQuestions: 1,
      difficulty: "beginner",
      questionType: "multiple_choice",
    });
    expect(generated.data.data.questions).toHaveLength(1);

    const beforeSave = await mock.get<{
      success: true;
      questions: unknown[];
    }>("/admin/lessons/2/questions");
    expect(beforeSave.data.questions).toHaveLength(0);

    const saved = await mock.post<{
      success: true;
      data: { created: number; questionIds: number[] };
    }>("/admin/lessons/2/questions/bulk", {
      source: "ai",
      difficulty: generated.data.data.difficulty,
      questions: generated.data.data.questions,
    });
    expect(saved.data.data.created).toBe(1);
    expect(saved.data.data.questionIds).toHaveLength(1);

    const candidate = await mock.post<{
      success: true;
      data: {
        questionId: number;
        question: { question: string; options: string[]; correctAnswer: string };
      };
    }>(`/admin/questions/${saved.data.data.questionIds[0]}/ai/regenerate`, {
      reason: "too_easy",
      feedback: "Add a subtle misconception.",
    });
    expect(candidate.data.data.question.question).toBeTruthy();

    const afterCandidate = await mock.get<{
      success: true;
      questions: Array<{ id: number; questionText: string }>;
    }>("/admin/lessons/2/questions");
    expect(afterCandidate.data.questions[0]?.questionText).toBe(
      generated.data.data.questions[0]?.question,
    );

    await expect(
      mock.post("/admin/lessons/1/ai/generate-questions", {
        numberOfQuestions: 1,
        difficulty: "beginner",
        questionType: "multiple_choice",
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("supports chat for both roles and validates message length", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");
    const studentResponse = await mock.post<{
      success: true;
      data: { message: string };
    }>("/ai/chat", { message: "Explain arrays." });
    expect(studentResponse.data.data.message).toContain("Explain arrays.");

    await signIn(mock, "admin@demo.quiz");
    const adminResponse = await mock.post<{
      success: true;
      data: { message: string };
    }>("/ai/chat", { message: "Explain functions." });
    expect(adminResponse.data.data.message).toContain("Explain functions.");

    await expect(mock.post("/ai/chat", { message: "   " })).rejects.toMatchObject({
      status: 422,
    });
    await expect(
      mock.post("/ai/chat", { message: "a".repeat(4001) }),
    ).rejects.toMatchObject({ status: 422 });
  });

  it("applies backend publish readiness and returns admin analytics", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "admin@demo.quiz");

    await expect(mock.post("/admin/lessons/2/publish")).rejects.toMatchObject({
      status: 409,
      errors: expect.arrayContaining([
        {
          questionId: null,
          message: "At least one question is required",
        },
      ]),
    });

    await mock.post("/admin/lessons/2/questions", {
      questionText: "Which keyword allows reassignment?",
      questionType: "multiple_choice",
      explanation: "let can be reassigned.",
      referenceAnswer: null,
      difficulty: "beginner",
      options: [
        { optionText: "const", isCorrect: false },
        { optionText: "let", isCorrect: true },
        { optionText: "class", isCorrect: false },
        { optionText: "import", isCorrect: false },
      ],
    });
    const published = await mock.post<{
      success: true;
      lesson: { status: string };
    }>("/admin/lessons/2/publish");
    expect(published.data.lesson.status).toBe("published");

    const analytics = await mock.get<{
      success: true;
      data: {
        attempts: { started: number; completed: number };
        questions: Array<{ questionId: number; answered: number }>;
        mostMissed: number[];
      };
    }>("/admin/lessons/2/analytics");
    expect(analytics.data.data).toMatchObject({
      attempts: { started: 0, completed: 0 },
      questions: [{ answered: 0 }],
      mostMissed: [],
    });

    const unpublished = await mock.post<{
      success: true;
      lesson: { status: string };
    }>("/admin/lessons/2/unpublish");
    expect(unpublished.data.lesson.status).toBe("draft");
  });

  it("aggregates attempt answers without returning student identifiers", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");
    const started = await mock.post<{
      data: { attempt: { id: number } };
    }>("/lessons/1/attempts");
    await mock.post(`/attempts/${started.data.data.attempt.id}/answers`, {
      questionId: 101,
      selectedOptionId: 1002,
    });

    await signIn(mock, "admin@demo.quiz");
    const result = await mock.get<{
      success: true;
      data: {
        attempts: { started: number; completed: number };
        questions: Array<{
          questionId: number;
          accuracy: number;
          answered: number;
          optionDistribution: Array<{ optionId: number; count: number }>;
        }>;
      };
    }>("/admin/lessons/1/analytics");
    expect(result.data.data.attempts).toEqual({ started: 1, completed: 0 });
    expect(result.data.data.questions[0]).toMatchObject({
      questionId: 101,
      accuracy: 1,
      answered: 1,
      optionDistribution: [{ optionId: 1002, count: 1 }],
    });
    expect(JSON.stringify(result.data.data)).not.toContain("student@demo.quiz");
  });

  it("supports attempt resume, saved free-text answers, hint, evaluation retry, and completion", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");
    const started = await mock.post<{
      data: { attempt: { id: number }; questions: unknown[] };
    }>("/lessons/1/attempts");
    const attemptId = started.data.data.attempt.id;

    await mock.post(`/ai/hint`, {
      attemptId,
      questionId: 101,
      hintLevel: 1,
    });
    const submittedChoice = await mock.post<{
      data: { correctOptionId: number; progress: { answered: number } };
    }>(`/attempts/${attemptId}/answers`, {
      questionId: 101,
      selectedOptionId: 1002,
    });
    expect(submittedChoice.data.data).toMatchObject({
      correctOptionId: 1002,
      progress: { answered: 1 },
    });

    forceNextMockAiEvaluationFailure();
    const submittedText = await mock.post<{
      data: { evaluationStatus: string; score: number | null };
    }>(`/attempts/${attemptId}/answers`, {
      questionId: 105,
      freeTextAnswer: "A reusable block of code that can accept parameters.",
    });
    expect(submittedText.data.data).toMatchObject({
      evaluationStatus: "unavailable",
      score: null,
    });

    const detail = await mock.get<{
      data: {
        attempt: { id: number; status: string };
        answers: Array<{ questionId: number; freeTextAnswer: string | null }>;
      };
    }>(`/attempts/${attemptId}`);
    expect(detail.data.data).toMatchObject({
      attempt: { id: attemptId, status: "in_progress" },
      answers: expect.arrayContaining([
        expect.objectContaining({
          questionId: 105,
          freeTextAnswer: "A reusable block of code that can accept parameters.",
        }),
      ]),
    });

    const retried = await mock.post<{
      data: { score: number; isCorrect: boolean };
    }>("/ai/evaluate-answer", {
      attemptId,
      questionId: 105,
      studentAnswer: "A reusable block of code that can accept parameters.",
    });
    expect(retried.data.data).toMatchObject({ score: 92, isCorrect: true });

    const explanation = await mock.post<{
      data: { questionId: number; correctOptionId: number; explanation: string };
    }>("/ai/explain", { attemptId, questionId: 101 });
    expect(explanation.data.data).toMatchObject({
      questionId: 101,
      correctOptionId: 1002,
      explanation: "let declares a block-scoped variable that can be reassigned.",
    });

    const completed = await mock.post<{
      data: { status: string; score: number };
    }>(`/attempts/${attemptId}/complete`);
    expect(completed.data.data.status).toBe("completed");

    const history = await mock.get<{
      data: {
        attempts: Array<{ id: number; status: string }>;
        pagination: { page: number; pageSize: number; total: number };
      };
    }>("/attempts", { params: { page: 1, pageSize: 20 } });
    expect(history.data.data).toMatchObject({
      attempts: [{ id: attemptId, status: "completed" }],
      pagination: { page: 1, pageSize: 20, total: 1 },
    });
  });

  it("provides weak-topic analysis and generates an unsaved practice quiz", async () => {
    const mock = createMockApiClient({ simulateLatency: false });
    await signIn(mock, "student@demo.quiz");

    const analysis = await mock.get<{
      data: {
        weakTopics: Array<{ topic: string; accuracy: number }>;
        strongTopics: Array<{ topic: string; accuracy: number }>;
      };
    }>("/ai/performance-analysis");
    expect(analysis.data.data).toMatchObject({
      weakTopics: [{ topic: "JavaScript arrays", accuracy: 0.2 }],
      strongTopics: [{ topic: "JavaScript variables", accuracy: 0.9 }],
    });

    await expect(
      mock.post("/ai/practice-quiz", {
        topic: "JavaScript variables",
        numberOfQuestions: 2,
      }),
    ).rejects.toMatchObject({ status: 400 });

    const quiz = await mock.post<{
      data: {
        topic: string;
        difficulty: string;
        questions: Array<{
          options: string[];
          correctAnswer: string;
          explanation: string;
        }>;
      };
    }>("/ai/practice-quiz", {
      topic: "javascript arrays",
      numberOfQuestions: 3,
    });
    expect(quiz.data.data).toMatchObject({
      topic: "JavaScript arrays",
      difficulty: "beginner",
    });
    expect(quiz.data.data.questions).toHaveLength(3);
    expect(quiz.data.data.questions[0].options).toContain(
      quiz.data.data.questions[0].correctAnswer,
    );
    expect(quiz.data.data.questions[0].explanation).toBeTruthy();

    const history = await mock.get<{
      data: { pagination: { total: number } };
    }>("/attempts");
    expect(history.data.data.pagination.total).toBe(0);
  });
});
