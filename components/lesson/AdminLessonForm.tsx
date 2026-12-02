"use client";

import { useState, type FormEvent } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import FormField from "@/components/ui/FormField";
import { messageForApiError, toApiError } from "@/lib/api";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import type {
  AdminLesson,
  AdminLessonWriteInput,
  LessonDifficulty,
} from "@/types/lesson";

type LessonField = keyof AdminLessonWriteInput;
type FieldErrors = Partial<Record<LessonField, string>>;
type FormValues = Omit<AdminLessonWriteInput, "videoUrl" | "topic" | "defaultDifficulty"> & {
  videoUrl: string;
  topic: string;
  defaultDifficulty: LessonDifficulty | "";
};

interface AdminLessonFormProps {
  initialData?: AdminLesson;
  submitLabel: string;
  onSubmit: (data: AdminLessonWriteInput) => Promise<void>;
}

const fieldNames: LessonField[] = [
  "title",
  "description",
  "videoUrl",
  "topic",
  "defaultDifficulty",
];

const parseDifficulty = (value: string): LessonDifficulty | "" => {
  if (
    value === "beginner" ||
    value === "intermediate" ||
    value === "advanced"
  ) {
    return value;
  }
  return "";
};

export default function AdminLessonForm({
  initialData,
  submitLabel,
  onSubmit,
}: AdminLessonFormProps) {
  const [values, setValues] = useState<FormValues>({
    title: initialData?.title ?? "",
    description: initialData?.description ?? "",
    videoUrl: initialData?.videoUrl ?? "",
    topic: initialData?.topic ?? "",
    defaultDifficulty: initialData?.defaultDifficulty ?? "",
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const updateValue = <K extends keyof FormValues>(
    field: K,
    value: FormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: FieldErrors = {};
    if (!values.title.trim()) errors.title = "A title is required.";
    if (values.videoUrl.trim() && !getYouTubeEmbedUrl(values.videoUrl.trim())) {
      errors.videoUrl = "Enter a valid YouTube video URL.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please correct the highlighted fields.");
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSaving(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim(),
        videoUrl: values.videoUrl.trim() || null,
        topic: values.topic.trim() || null,
        defaultDifficulty: values.defaultDifficulty || null,
      });
    } catch (requestError) {
      const apiError = toApiError(requestError);
      const nextFieldErrors: FieldErrors = {};
      for (const field of fieldNames) {
        const fieldError = apiError.errors.find((item) => item.field === field);
        if (fieldError) nextFieldErrors[field] = fieldError.message;
      }
      setFieldErrors(nextFieldErrors);
      setFormError(messageForApiError(apiError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && <Alert>{formError}</Alert>}
        {initialData?.status === "published" && (
          <Alert variant="info">
            This lesson is published. Unpublish it before editing its details.
          </Alert>
        )}

        <FormField
          label="Title"
          name="title"
          value={values.title}
          onChange={(event) => updateValue("title", event.target.value)}
          error={fieldErrors.title}
          required
          disabled={saving}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="description"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={values.description}
            onChange={(event) => updateValue("description", event.target.value)}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? "description-error" : undefined
            }
            disabled={saving}
            className={`w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60 ${
              fieldErrors.description ? "border-red-500" : ""
            }`}
          />
          {fieldErrors.description && (
            <p id="description-error" className="text-sm text-red-700">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <FormField
          label="YouTube video URL"
          name="videoUrl"
          type="url"
          value={values.videoUrl}
          onChange={(event) => updateValue("videoUrl", event.target.value)}
          error={fieldErrors.videoUrl}
          hint="Optional. Use a valid YouTube watch, short, shorts, or embed URL."
          disabled={saving}
        />

        <FormField
          label="Topic"
          name="topic"
          value={values.topic}
          onChange={(event) => updateValue("topic", event.target.value)}
          error={fieldErrors.topic}
          hint="Optional. Students use this topic for performance analysis."
          disabled={saving}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="defaultDifficulty"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Default difficulty
          </label>
          <select
            id="defaultDifficulty"
            name="defaultDifficulty"
            value={values.defaultDifficulty}
            onChange={(event) =>
              updateValue("defaultDifficulty", parseDifficulty(event.target.value))
            }
            aria-invalid={Boolean(fieldErrors.defaultDifficulty)}
            aria-describedby={
              fieldErrors.defaultDifficulty
                ? "defaultDifficulty-error"
                : undefined
            }
            disabled={saving}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">No default</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          {fieldErrors.defaultDifficulty && (
            <p id="defaultDifficulty-error" className="text-sm text-red-700">
              {fieldErrors.defaultDifficulty}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={saving} disabled={saving}>
            {saving ? "Saving..." : submitLabel}
          </Button>
          <Button as="link" href="/admin/lessons" variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
