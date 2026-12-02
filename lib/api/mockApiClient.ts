import type { User } from "@/types/auth";
import type { AdminAuthoringQuestion } from "@/types/adminAuthoring";
import { ApiError } from "./errors";
import { notifyUnauthorized, tokenStorage } from "./tokenStorage";
import type {
  ApiFieldError,
  ApiHttpClient,
  ApiRequestConfig,
  ApiResponse,
  HttpMethod,
} from "./types";

type MockOption = { id: number; text: string; isCorrect: boolean };
type MockQuestion = {
  id: number;
  questionText: string;
  questionType: "multiple_choice" | "free_text";
  explanation: string | null;
  referenceAnswer?: string;
  source?: "manual" | "ai";
  difficulty?: "beginner" | "intermediate" | "advanced" | null;
  position?: number;
  options: MockOption[];
};
type MockLesson = {
  id: number;
  title: string;
  topic: string;
  description: string;
  videoUrl: string | null;
  defaultDifficulty: "beginner" | "intermediate" | "advanced" | null;
  publishedAt: string | null;
  status: "draft" | "published";
  createdAt: string;
  questions: MockQuestion[];
};
type MockAttempt = {
  id: number;
  userId: number;
  lessonId: number;
  status: "in_progress" | "completed";
  startedAt: string;
  createdAt: string;
  totalQuestions: number;
  score: number;
  completedAt?: string;
};
type MockAnswer = {
  id: number;
  attemptId: number;
  questionId: number;
  selectedOptionId?: number;
  freeTextAnswer?: string;
  isCorrect?: boolean | null;
  score?: number | null;
  feedback?: string | null;
  explanation?: string | null;
  answeredAt: string;
};

const createdAt = "2026-01-15T12:00:00.000Z";
const seededUsers: Array<User & { password: string }> = [
  {
    id: 1,
    email: "student@demo.quiz",
    password: "Learn123!",
    phone: "",
    firstName: "Taylor",
    lastName: "Student",
    role: "student",
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
  },
  {
    id: 2,
    email: "admin@demo.quiz",
    password: "Learn123!",
    phone: "",
    firstName: "Alex",
    lastName: "Admin",
    role: "admin",
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
  },
];

const buildSeedLessons = (): MockLesson[] => [
  {
    id: 1,
    title: "JavaScript Fundamentals",
    topic: "JavaScript",
    description: "Core JavaScript concepts for new developers.",
    videoUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    defaultDifficulty: "beginner",
    publishedAt: createdAt,
    status: "published",
    createdAt,
    questions: [
      {
        id: 101,
        questionText: "Which keyword declares a reassignable variable?",
        questionType: "multiple_choice",
        explanation: "let declares a block-scoped variable that can be reassigned.",
        options: [
          { id: 1001, text: "const", isCorrect: false },
          { id: 1002, text: "let", isCorrect: true },
          { id: 1003, text: "class", isCorrect: false },
          { id: 1004, text: "import", isCorrect: false },
        ],
      },
      {
        id: 102,
        questionText: "Which value represents an intentional absence of a value?",
        questionType: "multiple_choice",
        explanation: "null is commonly used to represent an intentional empty value.",
        options: [
          { id: 1005, text: "undefined", isCorrect: false },
          { id: 1006, text: "NaN", isCorrect: false },
          { id: 1007, text: "null", isCorrect: true },
          { id: 1008, text: "false", isCorrect: false },
        ],
      },
      {
        id: 103,
        questionText: "Which method creates a new array from matching items?",
        questionType: "multiple_choice",
        explanation: "filter returns a new array containing items that pass its test.",
        options: [
          { id: 1009, text: "map", isCorrect: false },
          { id: 1010, text: "filter", isCorrect: true },
          { id: 1011, text: "forEach", isCorrect: false },
          { id: 1012, text: "reduce", isCorrect: false },
        ],
      },
      {
        id: 104,
        questionText: "What does === compare?",
        questionType: "multiple_choice",
        explanation: "Strict equality compares values without type coercion.",
        options: [
          { id: 1013, text: "Only types", isCorrect: false },
          { id: 1014, text: "Only values after coercion", isCorrect: false },
          { id: 1015, text: "Value and type", isCorrect: true },
          { id: 1016, text: "Object keys", isCorrect: false },
        ],
      },
      {
        id: 105,
        questionText: "In your own words, what is a JavaScript function?",
        questionType: "free_text",
        explanation: "A function is a reusable block of code that can accept inputs and return a value.",
        referenceAnswer:
          "A reusable block of code that can accept parameters and perform an operation.",
        options: [],
      },
    ],
  },
  {
    id: 2,
    title: "Working with JavaScript Arrays",
    topic: "JavaScript",
    description: "A draft lesson for admin authoring workflows.",
    videoUrl: null,
    defaultDifficulty: "beginner",
    publishedAt: null,
    status: "draft",
    createdAt,
    questions: [],
  },
];

const mockWeakTopics = [
  { topic: "JavaScript arrays", accuracy: 0.2, questionsAnswered: 5 },
];
const mockStrongTopics = [
  { topic: "JavaScript variables", accuracy: 0.9, questionsAnswered: 5 },
];
const mockPracticeQuestions = [
  {
    question: "Which array method keeps only items that pass a test?",
    options: ["map", "filter", "push", "slice"],
    correctAnswer: "filter",
    explanation: "filter creates a new array from items that pass its test.",
  },
  {
    question: "Which method adds an item to the end of an array?",
    options: ["pop", "shift", "push", "slice"],
    correctAnswer: "push",
    explanation: "push adds one or more items to the end of an array.",
  },
  {
    question: "Which method transforms every array item into a new value?",
    options: ["map", "find", "pop", "join"],
    correctAnswer: "map",
    explanation: "map returns a new array with each item transformed.",
  },
  {
    question: "What does an array's length property return?",
    options: ["Its final index", "Its number of items", "Its first item", "Its capacity"],
    correctAnswer: "Its number of items",
    explanation: "length reports how many items the array currently contains.",
  },
  {
    question: "Which method finds the first item that passes a test?",
    options: ["filter", "find", "map", "push"],
    correctAnswer: "find",
    explanation: "find returns the first matching item, or undefined if none match.",
  },
];

const clone = <T>(value: T): T => structuredClone(value);
const now = () => new Date().toISOString();
const state = {
  users: clone(seededUsers),
  lessons: buildSeedLessons(),
  attempts: [] as MockAttempt[],
  answers: [] as MockAnswer[],
  hints: new Map<string, number>(),
  nextAttemptId: 1,
  nextAnswerId: 1,
  nextLessonId: 3,
  nextQuestionId: 106,
  nextOptionId: 1017,
};

let nextErrorStatus: number | null = null;
let nextAiEvaluationFailure = false;

const statusMessage: Record<number, string> = {
  400: "The request is invalid.",
  401: "Please check your sign-in details, then try again.",
  403: "You don't have permission to do that.",
  404: "The requested item was not found.",
  409: "This action conflicts with the current state.",
  429: "Too many requests. Please try again shortly.",
  502: "The AI returned an invalid response.",
  503: "The AI service is unavailable.",
  504: "The AI request timed out.",
};

function throwApiError(
  status: number,
  message = statusMessage[status] ?? "Something went wrong.",
  errors: ApiFieldError[] = [],
): never {
  const error = new ApiError(status, `HTTP_${status}`, message, errors);
  if (status === 401 && tokenStorage.getToken()) notifyUnauthorized();
  throw error;
}

const publicUser = (user: User & { password: string }): User => ({
  id: user.id,
  email: user.email,
  phone: user.phone,
  firstName: user.firstName,
  lastName: user.lastName,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  deletedAt: user.deletedAt,
});

const delay = async (path: string, enabled: boolean) => {
  if (!enabled) return;
  const isAiCall = path.includes("/ai/");
  const minimum = isAiCall ? 900 : 250;
  const span = isAiCall ? 600 : 500;
  await new Promise((resolve) =>
    setTimeout(resolve, minimum + Math.floor(Math.random() * span)),
  );
};

const currentUser = () => {
  const tokenMatch = tokenStorage.getToken()?.match(/^mock-token-(\d+)$/);
  if (!tokenMatch) return undefined;
  return state.users.find(
    (user) => user.id === Number(tokenMatch[1]) && user.deletedAt === null,
  );
};

const requireUser = (role?: User["role"]) => {
  const user = currentUser();
  if (!user) throwApiError(401);
  if (role && user.role !== role) throwApiError(403);
  return user;
};

const lessonForStudent = (lesson: MockLesson) => ({
  id: lesson.id,
  title: lesson.title,
  description: lesson.description,
  videoUrl: lesson.videoUrl,
  questions: lesson.questions.map((question) => ({
    id: question.id,
    questionText: question.questionText,
    questionType: question.questionType,
    options: question.options.map(({ id, text }) => ({
      id,
      optionText: text,
    })),
  })),
});

const serializeAdminQuestion = (
  lesson: MockLesson,
  question: MockQuestion,
  index: number,
) => ({
  id: question.id,
  lessonId: lesson.id,
  questionText: question.questionText,
  questionType: question.questionType,
  explanation: question.explanation,
  referenceAnswer: question.referenceAnswer ?? null,
  source: question.source ?? "manual",
  difficulty:
    question.difficulty === undefined
      ? lesson.defaultDifficulty
      : question.difficulty,
  position: question.position ?? index + 1,
  options: question.options.map((option, optionIndex) => ({
    id: option.id,
    questionId: question.id,
    optionText: option.text,
    isCorrect: option.isCorrect,
    position: optionIndex + 1,
  })),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const validateMockQuestion = (
  questionText: string,
  questionType: string,
  referenceAnswer: string | null,
  options: MockOption[],
) => {
  const errors: string[] = [];
  if (!questionText.trim()) errors.push("Question text is required");

  if (questionType === "multiple_choice") {
    if (options.length !== 4) {
      errors.push("Multiple-choice questions require exactly four options");
    } else {
      const optionTexts = options.map((option) => option.text.trim());
      if (optionTexts.some((text) => !text)) {
        errors.push("Every option must have non-empty text");
      }
      if (
        new Set(optionTexts.map((text) => text.toLowerCase())).size !==
        optionTexts.length
      ) {
        errors.push("Options must be unique");
      }
      if (options.filter((option) => option.isCorrect).length !== 1) {
        errors.push("Exactly one option must be correct");
      }
    }
  } else if (questionType === "free_text") {
    if (!referenceAnswer?.trim()) {
      errors.push("Free-text questions require a reference answer");
    }
    if (options.length > 0) {
      errors.push("Free-text questions cannot have options");
    }
  } else {
    errors.push("Question type must be multiple_choice or free_text");
  }
  return errors;
};

const parseMockQuestionType = (
  value: string,
): MockQuestion["questionType"] | null => {
  if (value === "multiple_choice" || value === "free_text") return value;
  return null;
};

const serializeAttempt = (attempt: MockAttempt) => ({
  id: attempt.id,
  lessonId: attempt.lessonId,
  status: attempt.status,
  score: attempt.score,
  totalQuestions: attempt.totalQuestions,
  startedAt: attempt.startedAt,
  completedAt: attempt.completedAt ?? null,
  createdAt: attempt.createdAt,
});

const serializeAdminAttempt = (attempt: MockAttempt) => {
  const lesson = state.lessons.find((item) => item.id === attempt.lessonId);
  const user = state.users.find((item) => item.id === attempt.userId);
  const totalQuestions = lesson?.questions.length ?? attempt.totalQuestions;

  return {
    id: attempt.id,
    userId: attempt.userId,
    lessonId: attempt.lessonId,
    score: attempt.score,
    totalQuestions,
    percentage:
      totalQuestions > 0
        ? Math.round((attempt.score / totalQuestions) * 100)
        : 0,
    isSubmitted: attempt.status === "completed",
    submittedAt: attempt.completedAt ?? null,
    createdAt: attempt.createdAt,
    updatedAt: attempt.completedAt ?? attempt.createdAt,
    user: user ? publicUser(user) : null,
    lesson: lesson ? { id: lesson.id, title: lesson.title } : null,
  };
};

const answerForQuestion = (attemptId: number, questionId: number) =>
  state.answers.find(
    (answer) => answer.attemptId === attemptId && answer.questionId === questionId,
  );

const serializeAnswer = (answer: MockAnswer) => {
  const question = state.lessons
    .find((lesson) =>
      lesson.questions.some((item) => item.id === answer.questionId),
    )
    ?.questions.find((item) => item.id === answer.questionId);
  const selectedOption = question?.options.find(
    (option) => option.id === answer.selectedOptionId,
  );
  return {
    id: answer.id,
    questionId: answer.questionId,
    question: question
      ? { id: question.id, text: question.questionText }
      : null,
    selectedOption: selectedOption
      ? { id: selectedOption.id, text: selectedOption.text }
      : null,
    freeTextAnswer: answer.freeTextAnswer ?? null,
    isCorrect: answer.isCorrect ?? null,
    score: answer.score ?? null,
    feedback: answer.feedback ?? null,
    hintsUsed: state.hints.get(`${answer.attemptId}:${answer.questionId}`) ?? 0,
    explanation: answer.explanation ?? null,
    answeredAt: answer.answeredAt,
  };
};

const routeRequest = (
  method: HttpMethod,
  path: string,
  body: unknown,
  config?: ApiRequestConfig,
  aiEvaluationUnavailable = false,
): unknown => {
  const payload =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {};
  const route = path.replace(/^\/+|\/+$/g, "").split("?")[0];

  if (method === "post" && route === "auth/login") {
    const user = state.users.find(
      (candidate) =>
        candidate.deletedAt === null &&
        candidate.email.toLowerCase() ===
          String(payload.email ?? "").toLowerCase() &&
        candidate.password === payload.password,
    );
    if (!user) throwApiError(401);
    return {
      success: true,
      message: "Login successful",
      token: `mock-token-${user.id}`,
      user: publicUser(user),
    };
  }

  if (method === "get" && route === "auth/me") {
    return { success: true, user: publicUser(requireUser()) };
  }

  if (method === "put" && route === "auth/me") {
    const user = requireUser();
    const updates: Partial<User> = {};
    for (const field of ["firstName", "lastName", "phone"] as const) {
      if (Object.prototype.hasOwnProperty.call(payload, field)) {
        const value = payload[field];
        if (typeof value !== "string") {
          throwApiError(422, "Profile fields must be text.");
        }
        const normalized = value.trim();
        if (
          (field !== "phone" && (!normalized || normalized.length > 100)) ||
          (field === "phone" && normalized.length > 20)
        ) {
          throwApiError(422, "One or more profile fields are invalid.");
        }
        updates[field] = normalized;
      }
    }
    if (Object.keys(updates).length === 0) {
      throwApiError(400, "Provide at least one profile field to update.");
    }
    Object.assign(user, updates, { updatedAt: now() });
    return {
      success: true,
      message: "Profile updated successfully",
      user: publicUser(user),
    };
  }

  if (method === "post" && route === "ai/explain") {
    const user = requireUser("student");
    const attemptId = Number(payload.attemptId);
    const questionId = Number(payload.questionId);
    const attempt = state.attempts.find(
      (item) => item.id === attemptId && item.userId === user.id,
    );
    if (!attempt) throwApiError(404);
    const answer = answerForQuestion(attemptId, questionId);
    if (!answer) throwApiError(404, "Recorded answer not found");
    const question = state.lessons
      .find((lesson) => lesson.id === attempt.lessonId)
      ?.questions.find((item) => item.id === questionId);
    if (!question) throwApiError(404);
    const correctOption = question.options.find((option) => option.isCorrect);
    return {
      success: true,
      data: {
        questionId,
        selectedOptionId: answer.selectedOptionId ?? null,
        isCorrect: answer.isCorrect === true,
        correctOptionId: correctOption?.id ?? null,
        explanation:
          answer.explanation ||
          question.explanation ||
          "Review the main idea and compare it with your answer.",
        explanationStatus: answer.explanation ? "stored" : "ai",
      },
    };
  }

  if (method === "post" && route === "auth/register") {
    const email = String(payload.email ?? "").trim().toLowerCase();
    if (!email || !String(payload.password ?? "")) throwApiError(400);
    if (state.users.some((user) => user.email.toLowerCase() === email)) {
      throwApiError(409, "An account with this email already exists.");
    }
    const user: User & { password: string } = {
      id: Math.max(...state.users.map((item) => item.id)) + 1,
      email,
      password: String(payload.password),
      phone: String(payload.phone ?? ""),
      firstName: String(payload.firstName ?? "New"),
      lastName: String(payload.lastName ?? "Student"),
      role: "student",
      createdAt: now(),
      updatedAt: now(),
      deletedAt: null,
    };
    state.users.push(user);
    return {
      success: true,
      message: "Account created",
      token: `mock-token-${user.id}`,
      user: publicUser(user),
    };
  }

  if (method === "get" && route === "lessons") {
    requireUser("student");
    return {
      success: true,
      data: {
        lessons: state.lessons
          .filter((lesson) => lesson.status === "published")
          .map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            description: lesson.description,
            videoUrl: lesson.videoUrl,
            topic: lesson.topic,
            defaultDifficulty: lesson.defaultDifficulty,
            publishedAt: lesson.publishedAt,
          })),
      },
    };
  }

  const studentLessonMatch = route.match(/^lessons\/(\d+)$/);
  if (method === "get" && studentLessonMatch) {
    requireUser("student");
    const lesson = state.lessons.find(
      (item) => item.id === Number(studentLessonMatch[1]),
    );
    if (!lesson || lesson.status !== "published") throwApiError(404);
    return { success: true, data: lessonForStudent(lesson) };
  }

  const startAttemptMatch = route.match(/^lessons\/(\d+)\/attempts$/);
  if (method === "post" && startAttemptMatch) {
    const user = requireUser("student");
    const lessonId = Number(startAttemptMatch[1]);
    const lesson = state.lessons.find(
      (item) => item.id === lessonId && item.status === "published",
    );
    if (!lesson) throwApiError(404);
    let attempt = state.attempts.find(
      (item) =>
        item.lessonId === lessonId &&
        item.userId === user.id &&
        item.status === "in_progress",
    );
    if (!attempt) {
      attempt = {
        id: state.nextAttemptId++,
        userId: user.id,
        lessonId,
        status: "in_progress",
        startedAt: now(),
        createdAt: now(),
        totalQuestions: lesson.questions.length,
        score: 0,
      };
      state.attempts.push(attempt);
    }
    return {
      success: true,
      data: {
        attempt: serializeAttempt(attempt),
        lesson: { id: lesson.id, title: lesson.title },
        questions: lessonForStudent(lesson).questions,
        existingAnswers: Object.fromEntries(
          state.answers
            .filter((answer) => answer.attemptId === attempt.id)
            .map(({ questionId, selectedOptionId }) => [
              questionId,
              selectedOptionId ?? null,
            ]),
        ),
      },
    };
  }

  const submitAnswerMatch = route.match(/^attempts\/(\d+)\/answers$/);
  if (method === "post" && submitAnswerMatch) {
    const user = requireUser("student");
    const attemptId = Number(submitAnswerMatch[1]);
    const attempt = state.attempts.find(
      (item) => item.id === attemptId && item.userId === user.id,
    );
    if (!attempt || attempt.status !== "in_progress") throwApiError(404);
    const questionId = Number(payload.questionId);
    const question = state.lessons
      .find((lesson) => lesson.id === attempt.lessonId)
      ?.questions.find((item) => item.id === questionId);
    if (!question) throwApiError(404);
    if (answerForQuestion(attemptId, questionId)) {
      throwApiError(409, "This question has already been answered.");
    }
    const answer: MockAnswer = {
      id: state.nextAnswerId++,
      attemptId,
      questionId,
      answeredAt: now(),
    };
    if (question.questionType === "multiple_choice") {
      const selectedOptionId = Number(payload.selectedOptionId);
      const selectedOption = question.options.find(
        (option) => option.id === selectedOptionId,
      );
      if (!selectedOption) throwApiError(400);
      answer.selectedOptionId = selectedOptionId;
      answer.isCorrect = selectedOption.isCorrect;
      answer.score = selectedOption.isCorrect ? 1 : 0;
      answer.explanation = question.explanation || null;
      state.answers.push(answer);
      const correctOption = question.options.find((option) => option.isCorrect);
      return {
        success: true,
        data: {
          questionId,
          isCorrect: selectedOption.isCorrect,
          correctOptionId: correctOption?.id,
          explanation: answer.explanation,
          explanationStatus: answer.explanation ? "stored" : "unavailable",
          progress: {
            answered: state.answers.filter((item) => item.attemptId === attemptId).length,
            total: attempt.totalQuestions,
          },
        },
      };
    }
    const freeTextAnswer = String(payload.freeTextAnswer ?? "").trim();
    if (!freeTextAnswer) throwApiError(400);
    answer.freeTextAnswer = freeTextAnswer;
    answer.score = aiEvaluationUnavailable ? null : 80;
    answer.isCorrect = aiEvaluationUnavailable ? null : true;
    answer.feedback = aiEvaluationUnavailable
      ? null
      : "Good explanation. Add a little more detail for full credit.";
    answer.explanation = answer.feedback;
    state.answers.push(answer);
    return {
      success: true,
      data: {
        questionId,
        isCorrect: answer.isCorrect,
        score: answer.score,
        feedback: answer.feedback,
        evaluationStatus: aiEvaluationUnavailable ? "unavailable" : "ai",
        explanation: answer.explanation,
        explanationStatus: answer.explanation ? "ok" : "unavailable",
        progress: {
          answered: state.answers.filter((item) => item.attemptId === attemptId).length,
          total: attempt.totalQuestions,
        },
      },
    };
  }

  if (method === "post" && route === "ai/hint") {
    const user = requireUser("student");
    const attemptId = Number(payload.attemptId);
    const questionId = Number(payload.questionId);
    const hintLevel = Number(payload.hintLevel);
    if (!Number.isInteger(attemptId) || !Number.isInteger(questionId) ||
      !Number.isInteger(hintLevel) || hintLevel < 1 || hintLevel > 3) {
      throwApiError(422);
    }
    const attempt = state.attempts.find(
      (item) => item.id === attemptId && item.userId === user.id,
    );
    if (!attempt) throwApiError(404);
    if (attempt.status !== "in_progress") {
      throwApiError(409, "Attempt is already completed");
    }
    const question = state.lessons
      .find((lesson) => lesson.id === attempt.lessonId)
      ?.questions.find((item) => item.id === questionId);
    if (!question) throwApiError(404);
    if (answerForQuestion(attemptId, questionId)) {
      throwApiError(409, "Hints are unavailable after answering this question");
    }
    const key = `${attemptId}:${questionId}`;
    const used = state.hints.get(key) ?? 0;
    if (used >= 3) {
      throwApiError(429, "The hint limit for this question has been reached");
    }
    state.hints.set(key, used + 1);
    return {
      success: true,
      data: {
        questionId,
        hintLevel,
        hint: `Hint ${hintLevel}: Think about the key idea behind this question.`,
      },
    };
  }

  if (method === "post" && route === "ai/evaluate-answer") {
    const user = requireUser("student");
    const attemptId = Number(payload.attemptId);
    const questionId = Number(payload.questionId);
    const studentAnswer = String(payload.studentAnswer ?? "").trim();
    const attempt = state.attempts.find(
      (item) => item.id === attemptId && item.userId === user.id,
    );
    if (!attempt) throwApiError(404);
    if (attempt.status !== "in_progress") {
      throwApiError(409, "Attempt is already completed");
    }
    const question = state.lessons
      .find((lesson) => lesson.id === attempt.lessonId)
      ?.questions.find((item) => item.id === questionId);
    if (!question) throwApiError(404);
    if (question.questionType !== "free_text") {
      throwApiError(409, "Answer evaluation is only available for free-text questions");
    }
    const answer = answerForQuestion(attemptId, questionId);
    if (!answer || answer.freeTextAnswer !== studentAnswer || !studentAnswer) {
      throwApiError(409, "An answer has already been submitted for this question");
    }
    answer.score = 92;
    answer.isCorrect = true;
    answer.feedback = "Your answer identifies the key idea and explains it clearly.";
    answer.explanation = answer.feedback;
    return {
      success: true,
      data: {
        questionId,
        score: answer.score,
        verdict: "correct",
        feedback: answer.feedback,
        missingPoints: [],
        isCorrect: answer.isCorrect,
      },
    };
  }

  const completeAttemptMatch = route.match(/^attempts\/(\d+)\/complete$/);
  if (method === "post" && completeAttemptMatch) {
    const user = requireUser("student");
    const attempt = state.attempts.find(
      (item) =>
        item.id === Number(completeAttemptMatch[1]) &&
        item.userId === user.id,
    );
    if (!attempt) throwApiError(404);
    if (attempt.status !== "in_progress") {
      throwApiError(409, "Attempt is already completed");
    }
    const lesson = state.lessons.find((item) => item.id === attempt.lessonId);
    if (!lesson) throwApiError(404);
    const answers = state.answers.filter((answer) => answer.attemptId === attempt.id);
    const score = answers.reduce((total, answer) => {
      const question = lesson.questions.find((item) => item.id === answer.questionId);
      return (
        total +
        (question?.questionType === "free_text"
          ? (answer.score ?? 0) / 100
          : answer.isCorrect
            ? 1
            : 0)
      );
    }, 0);
    attempt.status = "completed";
    attempt.completedAt = now();
    attempt.score = score;
    return {
      success: true,
      data: {
        attemptId: attempt.id,
        status: "completed",
        score,
        totalQuestions: attempt.totalQuestions,
        completedAt: attempt.completedAt,
      },
    };
  }

  if (method === "get" && route === "attempts") {
    const user = requireUser("student");
    const page = Number(config?.params?.page ?? 1);
    const pageSize = Number(config?.params?.pageSize ?? 20);
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 50
    ) {
      throwApiError(422);
    }
    const attempts = state.attempts
      .filter((attempt) => attempt.userId === user.id)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    const total = attempts.length;
    return {
      success: true,
      data: {
        attempts: attempts
          .slice((page - 1) * pageSize, page * pageSize)
          .map(serializeAttempt),
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
    };
  }

  const attemptDetailMatch = route.match(/^attempts\/(\d+)$/);
  if (method === "get" && attemptDetailMatch) {
    const user = requireUser("student");
    const attempt = state.attempts.find(
      (item) =>
        item.id === Number(attemptDetailMatch[1]) && item.userId === user.id,
    );
    if (!attempt) throwApiError(404);
    return {
      success: true,
      data: {
        attempt: serializeAttempt(attempt),
        answers: state.answers
          .filter((answer) => answer.attemptId === attempt.id)
          .map(serializeAnswer),
      },
    };
  }

  if (method === "get" && route === "admin/users") {
    requireUser("admin");
    const users = state.users
      .filter((user) => user.role === "student" && user.deletedAt === null)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .map(publicUser);
    return { success: true, users, total: users.length };
  }

  if (method === "post" && route === "admin/users") {
    requireUser("admin");
    const firstName = String(payload.firstName ?? "").trim();
    const lastName = String(payload.lastName ?? "").trim();
    const email = String(payload.email ?? "").trim().toLowerCase();
    const password = String(payload.password ?? "");
    const errors: ApiFieldError[] = [];
    if (!firstName) {
      errors.push({ field: "firstName", message: "First name is required" });
    }
    if (!lastName) {
      errors.push({ field: "lastName", message: "Last name is required" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push({ field: "email", message: "Valid email is required" });
    }
    if (password.length < 6) {
      errors.push({
        field: "password",
        message: "Password must be at least 6 characters",
      });
    }
    if (payload.phone !== undefined && typeof payload.phone !== "string") {
      errors.push({ field: "phone", message: "Phone must be text" });
    }
    if (errors.length > 0) throwApiError(422, "Validation failed", errors);
    if (state.users.some((user) => user.email.toLowerCase() === email)) {
      throwApiError(400, "Email already in use");
    }

    const timestamp = now();
    const user: User & { password: string } = {
      id: Math.max(...state.users.map((item) => item.id)) + 1,
      email,
      phone: String(payload.phone ?? ""),
      password,
      firstName,
      lastName,
      role: "student",
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    };
    state.users.push(user);
    return {
      success: true,
      message: "Student created successfully",
      user: publicUser(user),
    };
  }

  const adminUserMatch = route.match(/^admin\/users\/(\d+)$/);
  if (adminUserMatch) {
    requireUser("admin");
    const user = state.users.find(
      (item) => item.id === Number(adminUserMatch[1]),
    );
    if (!user || user.deletedAt !== null) throwApiError(404, "User not found");

    if (method === "get") {
      return { success: true, user: publicUser(user) };
    }

    if (method === "put") {
      const { firstName, lastName, email, phone } = payload;
      if (typeof firstName === "string" && firstName) user.firstName = firstName;
      if (typeof lastName === "string" && lastName) user.lastName = lastName;
      if (typeof email === "string" && email) user.email = email;
      if (typeof phone === "string" && phone) user.phone = phone;
      user.updatedAt = now();
      return {
        success: true,
        message: "User updated successfully",
        user: publicUser(user),
      };
    }

    if (method === "delete") {
      if (user.role === "admin") throwApiError(403, "Cannot delete admin users");
      user.deletedAt = now();
      return { success: true, message: "User deleted successfully" };
    }
  }

  if (method === "get" && route === "admin/attempts/stats") {
    requireUser("admin");
    const completedAttempts = state.attempts
      .filter((attempt) => attempt.status === "completed")
      .sort((left, right) =>
        (right.completedAt ?? "").localeCompare(left.completedAt ?? ""),
      );
    return {
      success: true,
      totalAttempts: completedAttempts.length,
      recentAttempts: completedAttempts.slice(0, 5).map(serializeAdminAttempt),
    };
  }

  if (method === "get" && route === "admin/attempts") {
    requireUser("admin");
    const attempts = state.attempts
      .filter((attempt) => attempt.status === "completed")
      .sort((left, right) =>
        (right.completedAt ?? "").localeCompare(left.completedAt ?? ""),
      )
      .map(serializeAdminAttempt);
    const statsByLesson = new Map<
      number,
      {
        lessonId: number;
        totalAttempts: number;
        totalQuestions: number;
        totalScore: number;
        lesson: { id: number; title: string };
      }
    >();

    for (const attempt of attempts) {
      if (!attempt.lesson) continue;
      const current = statsByLesson.get(attempt.lessonId) ?? {
        lessonId: attempt.lessonId,
        totalAttempts: 0,
        totalQuestions: attempt.totalQuestions,
        totalScore: 0,
        lesson: attempt.lesson,
      };
      current.totalAttempts += 1;
      current.totalScore += attempt.score;
      statsByLesson.set(attempt.lessonId, current);
    }

    const lessonStats = Array.from(statsByLesson.values()).map((stat) => ({
      lessonId: stat.lessonId,
      totalAttempts: stat.totalAttempts,
      totalQuestions: stat.totalQuestions,
      averageScore:
        stat.totalAttempts > 0 && stat.totalQuestions > 0
          ? Math.round(
              (stat.totalScore /
                (stat.totalAttempts * stat.totalQuestions)) *
                100,
            )
          : 0,
      lesson: stat.lesson,
    }));

    return { success: true, attempts, lessonStats, total: attempts.length };
  }

  const adminLessonsMatch = route === "admin/lessons";
  if (method === "get" && adminLessonsMatch) {
    requireUser("admin");
    return {
      success: true,
      lessons: state.lessons.map(({ questions, ...lesson }) => ({
        ...lesson,
        questionCount: questions.length,
      })),
    };
  }

  const adminLessonMatch = route.match(/^admin\/lessons\/(\d+)$/);
  if (method === "get" && adminLessonMatch) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(adminLessonMatch[1]),
    );
    if (!lesson) throwApiError(404);
    return { success: true, lesson: clone(lesson) };
  }

  const generateLessonQuestionsMatch = route.match(
    /^admin\/lessons\/(\d+)\/ai\/generate-questions$/,
  );
  if (method === "post" && generateLessonQuestionsMatch) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(generateLessonQuestionsMatch[1]),
    );
    if (!lesson) throwApiError(404, "Lesson not found");
    if (lesson.status === "published") {
      throwApiError(409, "Unpublish the lesson before generating questions");
    }

    const count = Number(payload.numberOfQuestions);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      throwApiError(422, "Validation failed", [
        { field: "numberOfQuestions", message: "Choose between 1 and 20 questions" },
      ]);
    }
    const questionType = parseMockQuestionType(String(payload.questionType ?? ""));
    if (!questionType) {
      throwApiError(422, "Validation failed", [
        { field: "questionType", message: "Choose a supported question type" },
      ]);
    }
    if (
      payload.difficulty !== undefined &&
      payload.difficulty !== "beginner" &&
      payload.difficulty !== "intermediate" &&
      payload.difficulty !== "advanced"
    ) {
      throwApiError(422, "Validation failed", [
        { field: "difficulty", message: "Choose a supported difficulty" },
      ]);
    }
    const difficulty =
      payload.difficulty === "beginner" ||
      payload.difficulty === "intermediate" ||
      payload.difficulty === "advanced"
        ? payload.difficulty
        : lesson.defaultDifficulty ?? "beginner";
    const freeTextQuestions = [
      {
        question: "Explain how a JavaScript array can be transformed into a new array.",
        referenceAnswer:
          "Use a method such as map to return a new array containing transformed values.",
        explanation:
          "Array transformation methods return results without requiring the original array to be replaced.",
      },
      {
        question: "Describe when you would use the filter method.",
        referenceAnswer:
          "Use filter to create a new array containing items that pass a test.",
        explanation:
          "The callback determines which items are retained in the returned array.",
      },
    ];
    const questions = Array.from({ length: count }, (_, index) => {
      if (questionType === "multiple_choice") {
        const template = mockPracticeQuestions[index % mockPracticeQuestions.length];
        return {
          questionType,
          question: template.question,
          options: [...template.options],
          correctAnswer: template.correctAnswer,
          explanation: template.explanation,
        };
      }
      return {
        questionType,
        ...freeTextQuestions[index % freeTextQuestions.length],
      };
    });

    return {
      success: true,
      data: {
        lessonId: lesson.id,
        topic: lesson.topic || lesson.title,
        difficulty,
        questions,
      },
    };
  }

  const bulkSaveQuestionsMatch = route.match(
    /^admin\/lessons\/(\d+)\/questions\/bulk$/,
  );
  if (method === "post" && bulkSaveQuestionsMatch) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(bulkSaveQuestionsMatch[1]),
    );
    if (!lesson) throwApiError(404, "Lesson not found");
    if (lesson.status === "published") {
      throwApiError(409, "Unpublish the lesson before editing its questions");
    }
    if (payload.source !== "ai" && payload.source !== "manual") {
      throwApiError(422, "Validation failed", [
        { field: "source", message: "Source must be ai or manual" },
      ]);
    }
    if (
      !Array.isArray(payload.questions) ||
      payload.questions.length < 1 ||
      payload.questions.length > 20
    ) {
      throwApiError(422, "Validation failed", [
        { field: "questions", message: "Provide between 1 and 20 questions" },
      ]);
    }
    if (
      payload.difficulty !== undefined &&
      payload.difficulty !== "beginner" &&
      payload.difficulty !== "intermediate" &&
      payload.difficulty !== "advanced"
    ) {
      throwApiError(422, "Validation failed", [
        { field: "difficulty", message: "Choose a supported difficulty" },
      ]);
    }

    const difficulty =
      payload.difficulty === "beginner" ||
      payload.difficulty === "intermediate" ||
      payload.difficulty === "advanced"
        ? payload.difficulty
        : lesson.defaultDifficulty;
    const stagedQuestions: MockQuestion[] = [];
    const errors: Array<{ field: string; message: string }> = [];
    let stagedOptionCount = 0;
    for (const [index, rawQuestion] of payload.questions.entries()) {
      const item = isRecord(rawQuestion) ? rawQuestion : {};
      const questionText =
        typeof item.question === "string" ? item.question.trim() : "";
      const rawQuestionType =
        typeof item.questionType === "string" ? item.questionType : "";
      const questionType = parseMockQuestionType(rawQuestionType);
      const referenceAnswer =
        typeof item.referenceAnswer === "string" ? item.referenceAnswer : null;
      const optionTexts = Array.isArray(item.options)
        ? item.options.map((option) =>
            typeof option === "string" ? option : "",
          )
        : [];
      const correctAnswer =
        typeof item.correctAnswer === "string" ? item.correctAnswer : "";
      const optionInputs: MockOption[] = optionTexts.map((text) => ({
        id: 0,
        text,
        isCorrect: text === correctAnswer,
      }));
      const integrityErrors = validateMockQuestion(
        questionText,
        rawQuestionType,
        referenceAnswer,
        optionInputs,
      );
      if (questionText.length > 500) {
        integrityErrors.push("Question text must be 500 characters or fewer");
      }
      if (optionTexts.some((text) => text.length > 200)) {
        integrityErrors.push("Option text must be 200 characters or fewer");
      }
      if (referenceAnswer && referenceAnswer.length > 2000) {
        integrityErrors.push("Reference answer must be 2000 characters or fewer");
      }
      if (
        item.explanation !== undefined &&
        item.explanation !== null &&
        typeof item.explanation !== "string"
      ) {
        integrityErrors.push("Explanation must be text");
      }
      const explanation =
        typeof item.explanation === "string" ? item.explanation.trim() : null;
      if (explanation && explanation.length > 1000) {
        integrityErrors.push("Explanation must be 1000 characters or fewer");
      }
      if (!questionType) integrityErrors.push("Question type is invalid");

      if (integrityErrors.length > 0) {
        for (const message of integrityErrors) {
          errors.push({ field: `questions[${index}]`, message });
        }
        continue;
      }
      if (!questionType) continue;

      const questionId = state.nextQuestionId + stagedQuestions.length;
      stagedQuestions.push({
        id: questionId,
        questionText,
        questionType,
        explanation,
        referenceAnswer: referenceAnswer ?? undefined,
        source: payload.source,
        difficulty,
        position: lesson.questions.length + stagedQuestions.length + 1,
        options: optionInputs.map((option, optionIndex) => ({
          ...option,
          id: state.nextOptionId + stagedOptionCount + optionIndex,
        })),
      });
      stagedOptionCount += optionInputs.length;
    }
    if (errors.length > 0) throwApiError(422, "Validation failed", errors);

    state.nextQuestionId += stagedQuestions.length;
    state.nextOptionId += stagedOptionCount;
    lesson.questions.push(...stagedQuestions);
    return {
      success: true,
      data: {
        lessonId: lesson.id,
        created: stagedQuestions.length,
        questionIds: stagedQuestions.map((question) => question.id),
      },
    };
  }

  const regenerateQuestionMatch = route.match(
    /^admin\/questions\/(\d+)\/ai\/regenerate$/,
  );
  if (method === "post" && regenerateQuestionMatch) {
    requireUser("admin");
    const questionId = Number(regenerateQuestionMatch[1]);
    const lesson = state.lessons.find((item) =>
      item.questions.some((question) => question.id === questionId),
    );
    if (!lesson) throwApiError(404, "Question not found");
    if (lesson.status === "published") {
      throwApiError(409, "Unpublish the lesson before regenerating questions");
    }
    const question = lesson.questions.find((item) => item.id === questionId);
    if (!question) throwApiError(404, "Question not found");
    const reason = payload.reason;
    if (
      reason !== "unclear" &&
      reason !== "too_easy" &&
      reason !== "too_hard" &&
      reason !== "incorrect" &&
      reason !== "other"
    ) {
      throwApiError(422, "Validation failed", [
        { field: "reason", message: "Choose a regeneration reason" },
      ]);
    }
    if (
      payload.feedback !== undefined &&
      (typeof payload.feedback !== "string" || payload.feedback.length > 500)
    ) {
      throwApiError(422, "Validation failed", [
        { field: "feedback", message: "Feedback must be 500 characters or fewer" },
      ]);
    }
    const difficulty =
      question.difficulty ?? lesson.defaultDifficulty ?? "beginner";
    const candidate: AdminAuthoringQuestion = question.questionType === "multiple_choice"
      ? {
          questionType: "multiple_choice",
          question: "Which array method returns a new array of matching items?",
          options: ["map", "filter", "push", "slice"],
          correctAnswer: "filter",
          explanation: "filter returns a new array containing items that pass its test.",
        }
      : {
          questionType: "free_text",
          question: "Explain how to select matching items from a JavaScript array.",
          referenceAnswer:
            "Use filter with a callback that returns true for items to keep.",
          explanation:
            "The filter callback determines which array items appear in the new array.",
        };
    return {
      success: true,
      data: {
        questionId,
        topic: lesson.topic || lesson.title,
        difficulty,
        question: candidate,
      },
    };
  }

  const adminQuestionsMatch = route.match(
    /^admin\/lessons\/(\d+)\/questions$/,
  );
  if (
    (method === "get" || method === "post") &&
    adminQuestionsMatch
  ) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(adminQuestionsMatch[1]),
    );
    if (!lesson) throwApiError(404, "Lesson not found");
    if (lesson.status === "published" && method === "post") {
      throwApiError(409, "Unpublish the lesson before editing its questions");
    }

    if (method === "get") {
      return {
        success: true,
        questions: lesson.questions.map((question, index) =>
          serializeAdminQuestion(lesson, question, index),
        ),
      };
    }

    const questionText = String(payload.questionText ?? "");
    const rawQuestionType = String(payload.questionType ?? "");
    const questionType = parseMockQuestionType(rawQuestionType);
    const referenceAnswer =
      typeof payload.referenceAnswer === "string"
        ? payload.referenceAnswer
        : null;
    const optionInputs = Array.isArray(payload.options)
      ? payload.options.map((value) => {
          const option = isRecord(value) ? value : {};
          return {
            id: 0,
            text:
              typeof option.optionText === "string" ? option.optionText : "",
            isCorrect: option.isCorrect === true,
          };
        })
      : [];
    const integrityErrors = validateMockQuestion(
      questionText,
      rawQuestionType,
      referenceAnswer,
      optionInputs,
    );
    if (!questionType || integrityErrors.length) {
      throwApiError(
        422,
        "Validation failed",
        integrityErrors.map((message) => ({ message })),
      );
    }

    const difficulty =
      payload.difficulty === "beginner" ||
      payload.difficulty === "intermediate" ||
      payload.difficulty === "advanced"
        ? payload.difficulty
        : null;
    const question: MockQuestion = {
      id: state.nextQuestionId++,
      questionText: questionText.trim(),
      questionType,
      explanation:
        typeof payload.explanation === "string"
          ? payload.explanation
          : null,
      referenceAnswer: referenceAnswer ?? undefined,
      source: "manual",
      difficulty,
      position:
        Math.max(0, ...lesson.questions.map((item, index) => item.position ?? index + 1)) +
        1,
      options: optionInputs.map((option) => ({
        ...option,
        id: state.nextOptionId++,
      })),
    };
    lesson.questions.push(question);
    return {
      success: true,
      message: "Question created successfully",
      question: serializeAdminQuestion(
        lesson,
        question,
        lesson.questions.length - 1,
      ),
    };
  }

  const adminQuestionMatch = route.match(
    /^admin\/lessons\/(\d+)\/questions\/(\d+)$/,
  );
  if (
    (method === "put" || method === "delete") &&
    adminQuestionMatch
  ) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(adminQuestionMatch[1]),
    );
    if (!lesson) throwApiError(404, "Lesson not found");
    if (lesson.status === "published") {
      throwApiError(409, "Unpublish the lesson before editing its questions");
    }
    const questionIndex = lesson.questions.findIndex(
      (item) => item.id === Number(adminQuestionMatch[2]),
    );
    if (questionIndex < 0) throwApiError(404, "Question not found");
    const question = lesson.questions[questionIndex];

    if (method === "delete") {
      if (state.answers.some((answer) => answer.questionId === question.id)) {
        throwApiError(409, "A question with recorded answers cannot be deleted");
      }
      lesson.questions.splice(questionIndex, 1);
      return { success: true, message: "Question deleted successfully" };
    }

    if (
      Object.hasOwn(payload, "options") &&
      state.answers.some((answer) => answer.questionId === question.id)
    ) {
      throwApiError(
        409,
        "Options cannot be replaced after a question has been answered",
      );
    }
    const questionText =
      typeof payload.questionText === "string"
        ? payload.questionText
        : question.questionText;
    const rawQuestionType =
      typeof payload.questionType === "string"
        ? payload.questionType
        : question.questionType;
    const questionType = parseMockQuestionType(rawQuestionType);
    const referenceAnswer =
      payload.referenceAnswer === null
        ? null
        : typeof payload.referenceAnswer === "string"
          ? payload.referenceAnswer
          : question.referenceAnswer ?? null;
    const optionInputs = Object.hasOwn(payload, "options")
      ? Array.isArray(payload.options)
        ? payload.options.map((value) => {
            const option = isRecord(value) ? value : {};
            return {
              id: 0,
              text:
                typeof option.optionText === "string"
                  ? option.optionText
                  : "",
              isCorrect: option.isCorrect === true,
            };
          })
        : []
      : question.options;
    const integrityErrors = validateMockQuestion(
      questionText,
      rawQuestionType,
      referenceAnswer ?? null,
      optionInputs,
    );
    if (!questionType || integrityErrors.length) {
      throwApiError(
        422,
        "Validation failed",
        integrityErrors.map((message) => ({ message })),
      );
    }

    question.questionText = questionText.trim();
    question.questionType = questionType;
    if (Object.hasOwn(payload, "explanation")) {
      question.explanation =
        typeof payload.explanation === "string" ? payload.explanation : null;
    }
    question.referenceAnswer = referenceAnswer ?? undefined;
    if (Object.hasOwn(payload, "difficulty")) {
      question.difficulty =
        payload.difficulty === "beginner" ||
        payload.difficulty === "intermediate" ||
        payload.difficulty === "advanced"
          ? payload.difficulty
          : null;
    }
    if (Object.hasOwn(payload, "options")) {
      question.options = optionInputs.map((option) => ({
        ...option,
        id: state.nextOptionId++,
      }));
    }
    return {
      success: true,
      message: "Question updated successfully",
      question: serializeAdminQuestion(lesson, question, questionIndex),
    };
  }

  if (method === "put" && adminLessonMatch) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(adminLessonMatch[1]),
    );
    if (!lesson) throwApiError(404);
    if (lesson.status === "published") {
      throwApiError(409, "Unpublish the lesson before editing it");
    }

    const errors: Array<{ field: string; message: string }> = [];
    if (
      Object.hasOwn(payload, "title") &&
      (typeof payload.title !== "string" || !payload.title.trim())
    ) {
      errors.push({ field: "title", message: "Title is required" });
    }
    if (
      Object.hasOwn(payload, "description") &&
      typeof payload.description !== "string"
    ) {
      errors.push({ field: "description", message: "Must be a string" });
    }
    if (errors.length) throwApiError(409, "Validation failed", errors);

    if (typeof payload.title === "string") lesson.title = payload.title.trim();
    if (typeof payload.description === "string") {
      lesson.description = payload.description;
    }
    if (
      payload.videoUrl === null ||
      typeof payload.videoUrl === "string"
    ) {
      lesson.videoUrl = payload.videoUrl;
    }
    if (payload.topic === null) lesson.topic = "";
    else if (typeof payload.topic === "string") lesson.topic = payload.topic;
    if (
      payload.defaultDifficulty === null ||
      payload.defaultDifficulty === "beginner" ||
      payload.defaultDifficulty === "intermediate" ||
      payload.defaultDifficulty === "advanced"
    ) {
      lesson.defaultDifficulty = payload.defaultDifficulty;
    }
    return {
      success: true,
      message: "Lesson updated successfully",
      lesson: clone(lesson),
    };
  }

  if (method === "delete" && adminLessonMatch) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(adminLessonMatch[1]),
    );
    if (!lesson) throwApiError(404);
    const hasRecordedAnswers = lesson.questions.some((question) =>
      state.answers.some((answer) => answer.questionId === question.id),
    );
    if (hasRecordedAnswers) {
      throwApiError(409, "Cannot delete a lesson with recorded answers.");
    }
    state.lessons = state.lessons.filter((item) => item.id !== lesson.id);
    return { success: true, message: "Lesson deleted successfully" };
  }

  if (method === "post" && route === "admin/lessons") {
    requireUser("admin");
    if (typeof payload.title !== "string" || !payload.title.trim()) {
      throwApiError(422, "Validation failed", [
        { field: "title", message: "Title is required" },
      ]);
    }
    const lesson: MockLesson = {
      id: state.nextLessonId++,
      title: payload.title.trim(),
      topic: String(payload.topic ?? ""),
      description: String(payload.description ?? ""),
      videoUrl: typeof payload.videoUrl === "string" ? payload.videoUrl : null,
      defaultDifficulty:
        payload.defaultDifficulty === "beginner" ||
        payload.defaultDifficulty === "intermediate" ||
        payload.defaultDifficulty === "advanced"
          ? payload.defaultDifficulty
          : null,
      publishedAt: null,
      status: "draft",
      createdAt: now(),
      questions: [],
    };
    state.lessons.push(lesson);
    return {
      success: true,
      message: "Lesson created successfully",
      lesson: clone(lesson),
    };
  }

  const lessonAnalyticsMatch = route.match(
    /^admin\/lessons\/(\d+)\/analytics$/,
  );
  if (method === "get" && lessonAnalyticsMatch) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(lessonAnalyticsMatch[1]),
    );
    if (!lesson) throwApiError(404, "Lesson not found");

    const lessonAttempts = state.attempts.filter(
      (attempt) => attempt.lessonId === lesson.id,
    );
    const completedAttempts = lessonAttempts.filter(
      (attempt) => attempt.status === "completed",
    );
    const averageScore =
      completedAttempts.length === 0
        ? 0
        : completedAttempts.reduce(
            (total, attempt) =>
              total +
              attempt.score / Math.max(1, attempt.totalQuestions),
            0,
          ) / completedAttempts.length;
    const questions = lesson.questions.map((question) => {
      const questionAnswers = state.answers.filter((answer) => {
        const attempt = lessonAttempts.find(
          (item) => item.id === answer.attemptId,
        );
        return answer.questionId === question.id && Boolean(attempt);
      });
      const correctCount = questionAnswers.filter(
        (answer) => answer.isCorrect ?? (answer.score ?? 0) >= 80,
      ).length;
      const distribution = new Map<number, number>();
      for (const answer of questionAnswers) {
        if (answer.selectedOptionId === undefined) continue;
        distribution.set(
          answer.selectedOptionId,
          (distribution.get(answer.selectedOptionId) ?? 0) + 1,
        );
      }

      return {
        questionId: question.id,
        accuracy:
          questionAnswers.length === 0
            ? 0
            : correctCount / questionAnswers.length,
        answered: questionAnswers.length,
        optionDistribution: [...distribution.entries()].map(
          ([optionId, count]) => ({ optionId, count }),
        ),
      };
    });
    const mostMissed = [...questions]
      .filter((question) => question.answered > 0)
      .sort(
        (first, second) =>
          first.accuracy - second.accuracy ||
          first.questionId - second.questionId,
      )
      .slice(0, 5)
      .map((question) => question.questionId);

    return {
      success: true,
      data: {
        lessonId: lesson.id,
        attempts: {
          started: lessonAttempts.length,
          completed: completedAttempts.length,
        },
        averageScore,
        questions,
        mostMissed,
      },
    };
  }

  const publishMatch = route.match(
    /^admin\/lessons\/(\d+)\/(publish|unpublish)$/,
  );
  if (method === "post" && publishMatch) {
    requireUser("admin");
    const lesson = state.lessons.find(
      (item) => item.id === Number(publishMatch[1]),
    );
    if (!lesson) throwApiError(404);
    if (publishMatch[2] === "publish") {
      if (lesson.status !== "published") {
        const problems: Array<{
          questionId: number | null;
          message: string;
        }> = [];
        if (!lesson.title.trim()) {
          problems.push({
            questionId: null,
            message: "Lesson title is required",
          });
        }
        if (!lesson.description.trim()) {
          problems.push({
            questionId: null,
            message: "Lesson description is required",
          });
        }
        if (lesson.questions.length === 0) {
          problems.push({
            questionId: null,
            message: "At least one question is required",
          });
        } else {
          for (const question of lesson.questions) {
            const errors = validateMockQuestion(
              question.questionText,
              question.questionType,
              question.referenceAnswer ?? null,
              question.options,
            );
            for (const message of errors) {
              problems.push({ questionId: question.id, message });
            }
          }
        }
        if (problems.length > 0) {
          throwApiError(
            409,
            "Lesson is not ready to publish",
            problems.map(({ questionId, message }) => ({
              questionId,
              message,
            })),
          );
        }
      }
      lesson.status = "published";
    } else {
      lesson.status = "draft";
    }
    return { success: true, lesson: clone(lesson) };
  }

  if (method === "post" && route === "ai/chat") {
    requireUser();
    const message = String(payload.message ?? "").trim();
    if (!message || message.length > 4000) {
      throwApiError(422, "Validation failed", [
        {
          field: "message",
          message: "Message must be between 1 and 4000 characters",
        },
      ]);
    }
    return {
      success: true,
      data: { message: `Let's explore that together: ${message}` },
    };
  }

  if (method === "get" && route === "ai/performance-analysis") {
    requireUser("student");
    return {
      success: true,
      data: {
        summary:
          "You are doing well with variables. A little more practice with arrays will help.",
        weakTopics: clone(mockWeakTopics),
        strongTopics: clone(mockStrongTopics),
        recommendations: [
          "Practice choosing the right array method for a task.",
          "Try a few examples with filter, map, and find.",
        ],
      },
    };
  }

  if (method === "post" && route === "ai/practice-quiz") {
    requireUser("student");
    const topic = String(payload.topic ?? "").trim();
    const numberOfQuestions = Number(payload.numberOfQuestions);
    if (
      !Number.isInteger(numberOfQuestions) ||
      numberOfQuestions < 1 ||
      numberOfQuestions > 10
    ) {
      throwApiError(422);
    }
    const weakTopic = mockWeakTopics.find(
      (item) => item.topic.toLowerCase() === topic.toLowerCase(),
    );
    if (!weakTopic) {
      throwApiError(400, "Topic must match one of your weak topics");
    }
    return {
      success: true,
      data: {
        topic: weakTopic.topic,
        difficulty: weakTopic.accuracy < 0.4 ? "beginner" : "intermediate",
        questions: Array.from({ length: numberOfQuestions }, (_, index) =>
          clone(mockPracticeQuestions[index % mockPracticeQuestions.length]),
        ),
      },
    };
  }

  if (route.startsWith("ai/")) {
    requireUser();
    return {
      success: true,
      data: {
        message: "This mock AI response is for development only.",
        status: "mocked",
      },
    };
  }

  throwApiError(404, `Mock API route is not implemented: ${method.toUpperCase()} /${route}`);
};

const makeResponse = <T>(data: unknown): ApiResponse<T> => ({
  data: data as T,
  status: 200,
});

export const forceNextMockError = (status: number | null) => {
  nextErrorStatus = status;
  nextAiEvaluationFailure = false;
};

export const forceNextMockAiEvaluationFailure = () => {
  nextErrorStatus = null;
  nextAiEvaluationFailure = true;
};

export const resetMockApi = () => {
  state.users = clone(seededUsers);
  state.lessons = buildSeedLessons();
  state.attempts = [];
  state.answers = [];
  state.hints.clear();
  state.nextAttemptId = 1;
  state.nextAnswerId = 1;
  state.nextLessonId = 3;
  state.nextQuestionId = 106;
  state.nextOptionId = 1017;
  nextErrorStatus = null;
  nextAiEvaluationFailure = false;
};

export const createMockApiClient = (
  options: { simulateLatency?: boolean } = {},
): ApiHttpClient => {
  const simulateLatency = options.simulateLatency ?? true;

  const send = async <T>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    config?: ApiRequestConfig,
  ): Promise<ApiResponse<T>> => {
    await delay(path, simulateLatency);

    const route = path.replace(/^\/+|\/+$/g, "").split("?")[0];
    const payload =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    const isFreeTextAnswer =
      method === "post" &&
      /^attempts\/\d+\/answers$/.test(route) &&
      typeof payload.freeTextAnswer === "string";

    if (nextAiEvaluationFailure && isFreeTextAnswer) {
      nextAiEvaluationFailure = false;
      return makeResponse<T>(
        routeRequest(method, path, body, config, true),
      );
    }

    if (nextErrorStatus !== null) {
      const status = nextErrorStatus;
      nextErrorStatus = null;
      throwApiError(status);
    }

    try {
      return makeResponse<T>(routeRequest(method, path, body, config));
    } catch (error) {
      if (error instanceof ApiError) throw error;
      console.error("Mock API request failed", error);
      throw new ApiError(500, "MOCK_ERROR", "The mock API request failed.");
    }
  };

  return {
    get: <T>(path: string, config?: ApiRequestConfig) =>
      send<T>("get", path, undefined, config),
    post: <T>(path: string, body?: unknown, config?: ApiRequestConfig) =>
      send<T>("post", path, body, config),
    put: <T>(path: string, body?: unknown, config?: ApiRequestConfig) =>
      send<T>("put", path, body, config),
    delete: <T>(path: string, config?: ApiRequestConfig) =>
      send<T>("delete", path, undefined, config),
  };
};
