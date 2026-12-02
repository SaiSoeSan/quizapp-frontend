"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import AiQuestionAuthoringPanel from "@/components/lesson/AiQuestionAuthoringPanel";
import ManualQuestionForm from "@/components/lesson/ManualQuestionForm";
import LessonPublishPanel from "@/components/lesson/LessonPublishPanel";
import QuestionRegenerationPanel from "@/components/lesson/QuestionRegenerationPanel";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/Loading";
import PageContainer from "@/components/ui/PageContainer";
import { messageForApiError } from "@/lib/api";
import { lessonService } from "@/services/lessonService";
import type {
  AdminLesson,
  AdminLessonQuestion,
  AdminQuestionUpdateInput,
  AdminQuestionWriteInput,
} from "@/types/lesson";

const sourceClass = {
  manual: "bg-slate-100 text-slate-800",
  ai: "bg-purple-100 text-purple-900",
};

const typeLabel = {
  multiple_choice: "Multiple choice",
  free_text: "Free text",
};

export default function AdminLessonQuestionsPage() {
  const { lessonId: rawLessonId } = useParams<{ lessonId: string }>();
  const lessonId = Number(rawLessonId);
  const [lesson, setLesson] = useState<AdminLesson | null>(null);
  const [questions, setQuestions] = useState<AdminLessonQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingQuestion, setEditingQuestion] =
    useState<AdminLessonQuestion | null>(null);
  const [deletingQuestionId, setDeletingQuestionId] = useState<number | null>(
    null,
  );
  const [reloadCount, setReloadCount] = useState(0);
  const [regenerateQuestionId, setRegenerateQuestionId] = useState<
    number | null
  >(null);

  useEffect(() => {
    const requestedId = Number(
      new URLSearchParams(window.location.search).get("regenerate"),
    );
    setRegenerateQuestionId(
      Number.isInteger(requestedId) && requestedId > 0 ? requestedId : null,
    );
  }, [lessonId]);

  useEffect(() => {
    if (
      regenerateQuestionId !== null &&
      questions.some((question) => question.id === regenerateQuestionId)
    ) {
      document
        .getElementById(`question-${regenerateQuestionId}`)
        ?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }
  }, [questions, regenerateQuestionId]);

  useEffect(() => {
    let active = true;
    const loadQuestions = async () => {
      if (!Number.isInteger(lessonId) || lessonId < 1) {
        setPageError("This lesson could not be found.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setPageError(null);
      try {
        const [lessonResult, questionResult] = await Promise.all([
          lessonService.getAdminById(lessonId),
          lessonService.listAdminQuestions(lessonId),
        ]);
        if (active) {
          setLesson(lessonResult);
          setQuestions(questionResult);
        }
      } catch (requestError) {
        if (active) setPageError(messageForApiError(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadQuestions();
    return () => {
      active = false;
    };
  }, [lessonId, reloadCount]);

  const sortedQuestions = [...questions].sort(
    (first, second) =>
      first.position - second.position || first.id - second.id,
  );
  const canEdit = lesson?.status === "draft";

  const saveQuestion = async (data: AdminQuestionWriteInput) => {
    if (editingQuestion) {
      const optionsChanged =
        editingQuestion.questionType !== data.questionType ||
        (data.questionType === "multiple_choice" &&
          (editingQuestion.options.length !== data.options.length ||
            editingQuestion.options.some(
              (option, index) =>
                option.optionText.trim() !==
                  data.options[index]?.optionText.trim() ||
                option.isCorrect !== data.options[index]?.isCorrect,
            )));
      const { options: questionOptions, ...fields } = data;
      const updateData: AdminQuestionUpdateInput = optionsChanged
        ? { ...fields, options: questionOptions }
        : fields;
      await lessonService.updateAdminQuestion(
        lessonId,
        editingQuestion.id,
        updateData,
      );
    } else {
      await lessonService.createAdminQuestion(lessonId, data);
    }

    setShowForm(false);
    setEditingQuestion(null);
    setSuccessMessage(
      editingQuestion ? "Question updated." : "Question added.",
    );
    setReloadCount((count) => count + 1);
  };

  const deleteQuestion = async (question: AdminLessonQuestion) => {
    const confirmation = await Swal.fire({
      title: "Delete this question?",
      text: "This action cannot be undone.",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Delete question",
    });
    if (!confirmation.isConfirmed) return;

    setDeletingQuestionId(question.id);
    setPageError(null);
    setSuccessMessage(null);
    try {
      await lessonService.deleteAdminQuestion(lessonId, question.id);
      setQuestions((current) =>
        current.filter((item) => item.id !== question.id),
      );
      setSuccessMessage("Question deleted.");
    } catch (requestError) {
      setPageError(messageForApiError(requestError));
    } finally {
      setDeletingQuestionId(null);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingQuestion(null);
  };

  if (loading) {
    return (
      <PageContainer>
        <LoadingSpinner title="Loading lesson questions..." />
      </PageContainer>
    );
  }

  if (pageError && !lesson) {
    return (
      <PageContainer>
        <div className="space-y-4">
          <Alert>{pageError}</Alert>
          <Button as="link" href="/admin/lessons" variant="outline">
            Back to lessons
          </Button>
        </div>
      </PageContainer>
    );
  }

  if (!lesson) {
    return (
      <PageContainer>
        <Alert>This lesson could not be found.</Alert>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
            Admin workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)]">
            Questions
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            {lesson.title}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            as="link"
            href={`/admin/lessons/${lessonId}/analytics`}
            variant="outline"
          >
            Analytics
          </Button>
          <Button as="link" href="/admin/lessons" variant="outline">
            Back to lessons
          </Button>
          {canEdit && (
            <Button
              onClick={() => {
                if (showForm) {
                  cancelForm();
                } else {
                  setEditingQuestion(null);
                  setShowForm(true);
                  setPageError(null);
                }
              }}
            >
              {showForm ? "Close form" : "Add question"}
            </Button>
          )}
        </div>
      </header>

      {!canEdit && (
        <Alert variant="info">
          Unpublish to edit questions. Editing and deletion are disabled while
          this lesson is published.
        </Alert>
      )}
      {pageError && <Alert>{pageError}</Alert>}
      {successMessage && <Alert variant="success">{successMessage}</Alert>}

      <LessonPublishPanel
        lesson={lesson}
        questions={sortedQuestions}
        onLessonChanged={setLesson}
      />

      <AiQuestionAuthoringPanel
        lessonId={lessonId}
        lessonStatus={lesson.status}
        defaultDifficulty={lesson.defaultDifficulty}
        onQuestionsUpdated={() => setReloadCount((count) => count + 1)}
      />

      {canEdit && showForm && (
        <div className="mb-6">
          <h2 className="mb-3 text-xl font-semibold text-[var(--text-primary)]">
            {editingQuestion ? "Edit question" : "Add question"}
          </h2>
          <ManualQuestionForm
            key={editingQuestion?.id ?? "new-question"}
            initialData={editingQuestion ?? undefined}
            defaultDifficulty={lesson.defaultDifficulty}
            submitLabel={editingQuestion ? "Save question" : "Add question"}
            onSubmit={saveQuestion}
            onCancel={cancelForm}
          />
        </div>
      )}

      {sortedQuestions.length === 0 ? (
        <EmptyState
          title="No questions yet"
          description="Add a multiple-choice or free-text question to this lesson."
          action={
            canEdit && !showForm ? (
              <Button
                onClick={() => {
                  setEditingQuestion(null);
                  setShowForm(true);
                }}
              >
                Add question
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {sortedQuestions.map((question) => (
            <div
              key={question.id}
              id={`question-${question.id}`}
              className="scroll-mt-24"
            >
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Position {question.position} ·{" "}
                      {typeLabel[question.questionType]}
                    </p>
                    <h2 className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                      {question.questionText}
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${sourceClass[question.source]}`}
                      >
                        {question.source}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-800">
                        {question.difficulty ?? "No difficulty"}
                      </span>
                    </div>

                    {question.questionType === "multiple_choice" ? (
                      <ol className="mt-4 list-[upper-alpha] space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                        {question.options.map((option) => (
                          <li key={option.id}>
                            {option.optionText}
                            {option.isCorrect && (
                              <span className="ml-2 font-semibold text-green-800">
                                Correct answer
                              </span>
                            )}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-4 text-sm text-[var(--text-secondary)]">
                        <span className="font-medium">Reference answer:</span>{" "}
                        {question.referenceAnswer}
                      </p>
                    )}
                    {question.explanation && (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                        <span className="font-medium">Explanation:</span>{" "}
                        {question.explanation}
                      </p>
                    )}
                  </div>
                  {canEdit && (
                    <div className="flex shrink-0 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingQuestion(question);
                          setShowForm(true);
                          setPageError(null);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={deletingQuestionId === question.id}
                        onClick={() => void deleteQuestion(question)}
                      >
                        {deletingQuestionId === question.id
                          ? "Deleting..."
                          : "Delete"}
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
              {canEdit && (
                <QuestionRegenerationPanel
                  lessonId={lessonId}
                  question={question}
                  autoOpen={regenerateQuestionId === question.id}
                  onUpdated={() => setReloadCount((count) => count + 1)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
