import { useCallback, useEffect, useRef, useState } from "react";
import type {
  FieldPath,
  FieldPathValue,
  FieldValues,
  UseFormReturn,
} from "react-hook-form";

export type AutosaveFormSubmission<
  TValues extends FieldValues,
  TField extends FieldPath<TValues>,
  TInput,
> =
  | {
      field: TField;
      kind: "noop";
      value: FieldPathValue<TValues, TField>;
    }
  | {
      field: TField;
      kind: "invalid";
      message: string;
    }
  | {
      field: TField;
      input: TInput;
      kind: "submit";
      requiresConfirmation?: boolean | undefined;
      value: FieldPathValue<TValues, TField>;
    };

type AutosaveSubmitSubmission<
  TValues extends FieldValues,
  TField extends FieldPath<TValues>,
  TInput,
> = Extract<
  AutosaveFormSubmission<TValues, TField, TInput>,
  { kind: "submit" }
>;

type UseAutosaveFormOptions<
  TValues extends FieldValues,
  TField extends FieldPath<TValues>,
  TInput,
  TResult,
> = {
  createSubmission: (args: {
    field: TField;
    values: TValues;
  }) => AutosaveFormSubmission<TValues, TField, TInput>;
  enabled: boolean;
  form: UseFormReturn<TValues>;
  confirmationDelayMs?: number | undefined;
  getResultValues: (result: TResult) => TValues;
  getSavedValue: (field: TField) => FieldPathValue<TValues, TField>;
  onError: (error: unknown) => void;
  onSaved?:
    | ((args: { field: TField; result: TResult }) => void | Promise<void>)
    | undefined;
  savedStatusVisibleMs?: number | undefined;
  submit: (input: TInput) => Promise<TResult | undefined>;
};

const DEFAULT_SAVED_STATUS_VISIBLE_MS = 1800;

export type AutosaveConfirmationTimer = {
  current: ReturnType<typeof setTimeout> | null;
};

/** Clears a delayed autosave confirmation before it becomes visible. */
export const clearAutosaveConfirmationTimer = (
  timerRef: AutosaveConfirmationTimer,
) => {
  if (!timerRef.current) return;
  clearTimeout(timerRef.current);
  timerRef.current = null;
};

/** Schedules confirmation UI after blur/focus events have settled. */
export const scheduleAutosaveConfirmation = <TSubmission>({
  delayMs,
  setPending,
  submission,
  timerRef,
}: {
  delayMs: number;
  setPending: (submission: TSubmission) => void;
  submission: TSubmission;
  timerRef: AutosaveConfirmationTimer;
}) => {
  clearAutosaveConfirmationTimer(timerRef);

  if (delayMs <= 0) {
    setPending(submission);
    return;
  }

  timerRef.current = setTimeout(() => {
    timerRef.current = null;
    setPending(submission);
  }, delayMs);
};

export const applyAutosaveResultToForm = <
  TValues extends FieldValues,
  TField extends FieldPath<TValues>,
>({
  field,
  form,
  nextValues,
}: {
  field: TField;
  form: Pick<UseFormReturn<TValues>, "reset" | "resetField">;
  nextValues: TValues;
}) => {
  form.reset(nextValues, { keepDirtyValues: true });
  form.resetField(field, {
    defaultValue: nextValues[field as keyof TValues] as FieldPathValue<
      TValues,
      TField
    >,
  });
};

/** Reusable dirty-field autosave flow for React Hook Form settings forms. */
export const useAutosaveForm = <
  TValues extends FieldValues,
  TField extends FieldPath<TValues>,
  TInput,
  TResult,
>({
  createSubmission,
  enabled,
  form,
  confirmationDelayMs = 0,
  getResultValues,
  getSavedValue,
  onError,
  onSaved,
  savedStatusVisibleMs = DEFAULT_SAVED_STATUS_VISIBLE_MS,
  submit,
}: UseAutosaveFormOptions<TValues, TField, TInput, TResult>) => {
  const [savingField, setSavingField] = useState<TField | null>(null);
  const [savedField, setSavedField] = useState<TField | null>(null);
  const [pendingSubmission, setPendingSubmission] =
    useState<AutosaveSubmitSubmission<TValues, TField, TInput> | null>(null);
  const savedStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const confirmationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    return () => {
      if (savedStatusTimerRef.current) {
        clearTimeout(savedStatusTimerRef.current);
      }
      clearAutosaveConfirmationTimer(confirmationTimerRef);
    };
  }, []);

  const clearSavedField = useCallback((field: TField) => {
    setSavedField((current) => (current === field ? null : current));
  }, []);

  const markFieldSaved = useCallback(
    (field: TField) => {
      if (savedStatusTimerRef.current) {
        clearTimeout(savedStatusTimerRef.current);
      }
      setSavedField(field);
      savedStatusTimerRef.current = setTimeout(() => {
        setSavedField((current) => (current === field ? null : current));
      }, savedStatusVisibleMs);
    },
    [savedStatusVisibleMs],
  );

  const clearFieldFeedback = useCallback(
    (field: TField) => {
      form.clearErrors(field);
      form.clearErrors("root");
      clearSavedField(field);
    },
    [clearSavedField, form],
  );

  const resetField = useCallback(
    (field: TField) => {
      form.resetField(field, { defaultValue: getSavedValue(field) });
      clearFieldFeedback(field);
    },
    [clearFieldFeedback, form, getSavedValue],
  );

  const saveSubmission = useCallback(
    async (submission: AutosaveSubmitSubmission<TValues, TField, TInput>) => {
      setSavingField(submission.field);
      clearFieldFeedback(submission.field);

      try {
        const result = await submit(submission.input);
        if (!result) return;

        applyAutosaveResultToForm({
          field: submission.field,
          form,
          nextValues: getResultValues(result),
        });
        markFieldSaved(submission.field);
        await onSaved?.({ field: submission.field, result });
      } catch (error) {
        onError(error);
      } finally {
        setSavingField(null);
      }
    },
    [
      clearFieldFeedback,
      form,
      getResultValues,
      markFieldSaved,
      onError,
      onSaved,
      submit,
    ],
  );

  const commitField = useCallback(
    async (field: TField) => {
      if (!enabled || savingField !== null) return;
      if (!form.getFieldState(field).isDirty) {
        clearFieldFeedback(field);
        return;
      }

      const isValid = await form.trigger(field, { shouldFocus: false });
      if (!isValid) {
        clearSavedField(field);
        return;
      }

      const submission = createSubmission({
        field,
        values: form.getValues(),
      });

      if (submission.kind === "noop") {
        form.resetField(field, { defaultValue: submission.value });
        clearFieldFeedback(field);
        return;
      }

      if (submission.kind === "invalid") {
        clearSavedField(field);
        form.setError(field, {
          type: "validate",
          message: submission.message,
        });
        return;
      }

      form.setValue(field, submission.value, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: false,
      });

      if (submission.requiresConfirmation) {
        scheduleAutosaveConfirmation({
          delayMs: confirmationDelayMs,
          setPending: setPendingSubmission,
          submission,
          timerRef: confirmationTimerRef,
        });
        return;
      }

      await saveSubmission(submission);
    },
    [
      clearFieldFeedback,
      clearSavedField,
      confirmationDelayMs,
      createSubmission,
      enabled,
      form,
      saveSubmission,
      savingField,
    ],
  );

  const cancelPendingSubmission = useCallback(() => {
    clearAutosaveConfirmationTimer(confirmationTimerRef);
    const submission = pendingSubmission;
    setPendingSubmission(null);
    if (submission) resetField(submission.field);
  }, [pendingSubmission, resetField]);

  const clearPendingSubmission = useCallback(() => {
    clearAutosaveConfirmationTimer(confirmationTimerRef);
    setPendingSubmission(null);
  }, []);

  const confirmPendingSubmission = useCallback(() => {
    clearAutosaveConfirmationTimer(confirmationTimerRef);
    const submission = pendingSubmission;
    if (!submission) return;
    setPendingSubmission(null);
    void saveSubmission(submission);
  }, [pendingSubmission, saveSubmission]);

  return {
    cancelPendingSubmission,
    clearFieldFeedback,
    clearPendingSubmission,
    commitField,
    confirmPendingSubmission,
    pendingSubmission,
    resetField,
    savedField,
    savingField,
  };
};
