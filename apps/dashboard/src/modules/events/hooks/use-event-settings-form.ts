import { useTranslation } from "@runsheet/i18n";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useEffectEvent, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  type AutosaveFormSubmission,
  useAutosaveForm,
} from "@/components/form/use-autosave-form";
import { isAppError } from "@/lib/app-error";
import { useFormErrorHandlers } from "@/lib/form-errors";
import { zodResolver } from "@/lib/zod-resolver";
import { useUpdateEvent } from "@/modules/events/api/use-update-event";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import {
  EVENT_SETTINGS_FORM_ERROR_MESSAGES,
  type EventSettingsFormValues,
  getEventSettingsFormDefaults,
  getSavedValueForField,
  SLUG_DIALOG_OPEN_DELAY_MS,
} from "@/modules/events/hooks/use-event-settings-form/helpers";
import { createEventSettingsFormSchema } from "@/modules/events/hooks/use-event-settings-form/schema";
import {
  type EventSettingsField,
  type EventSettingsUpdateInput,
  getEventSettingsAutosaveDecision,
  getEventSettingsPostSaveAction,
} from "@/modules/events/lib/event-settings-autosave";

export type { EventSettingsFormValues };

type EventSettingsFormOptions = {
  canEdit: boolean;
  event: ActiveEvent;
  workspaceSlug: string;
};

type EventSettingsSubmission = AutosaveFormSubmission<
  EventSettingsFormValues,
  EventSettingsField,
  EventSettingsUpdateInput
>;

/** Owns React Hook Form setup and event-specific autosave mapping for General settings. */
export const useEventSettingsForm = ({
  canEdit,
  event,
  workspaceSlug,
}: EventSettingsFormOptions) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
  const { applyServerError } = useFormErrorHandlers();
  const { mutate } = useUpdateEvent(event.id);

  const formSchema = useMemo(() => createEventSettingsFormSchema(t), [t]);

  const form = useForm<EventSettingsFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getEventSettingsFormDefaults(event),
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const applyMutationError = useCallback(
    (caught: unknown) => {
      applyServerError(form, isAppError(caught) ? caught : null, {
        messages: EVENT_SETTINGS_FORM_ERROR_MESSAGES,
      });
    },
    [applyServerError, form],
  );

  const createSubmission = useCallback(
    ({
      field,
      values,
    }: {
      field: EventSettingsField;
      values: EventSettingsFormValues;
    }): EventSettingsSubmission => {
      const decision = getEventSettingsAutosaveDecision({
        draftValue: values[field],
        field,
        savedValue: getSavedValueForField(event, field),
      });

      if (decision.kind === "invalid") {
        return { field, kind: "invalid", message: t(decision.messageKey) };
      }
      if (decision.kind === "noop") {
        return { field, kind: "noop", value: decision.value };
      }
      return {
        field,
        input: decision.input,
        kind: "submit",
        requiresConfirmation: field === "slug",
        value: decision.value,
      };
    },
    [event, t],
  );

  const {
    cancelPendingSubmission,
    clearPendingSubmission,
    clearFieldFeedback,
    commitField,
    confirmPendingSubmission,
    pendingSubmission,
    resetField,
    savedField,
    savingField,
  } = useAutosaveForm<
    EventSettingsFormValues,
    EventSettingsField,
    EventSettingsUpdateInput,
    ActiveEvent
  >({
    confirmationDelayMs: SLUG_DIALOG_OPEN_DELAY_MS,
    createSubmission,
    enabled: canEdit,
    form,
    getResultValues: (updated) => ({
      name: updated.name,
      slug: updated.slug,
      timezone: updated.timezone,
      description: updated.description ?? "",
      location: updated.location ?? "",
    }),
    getSavedValue: (field) => getSavedValueForField(event, field),
    onError: applyMutationError,
    onSaved: async ({ field, result }) => {
      const action = getEventSettingsPostSaveAction({
        field,
        resultSlug: result.slug,
        savedSlug: event.slug,
      });

      if (action.kind === "navigate-to-slug") {
        toast.success(t("events.settings.general.identity.slug.changed"));
        await navigate({
          to: "/$workspaceSlug/events/$eventSlug/settings",
          params: { workspaceSlug, eventSlug: action.slug },
          replace: true,
        });
      } else if (action.kind === "refresh-shell") {
        await router.invalidate();
      }
    },
    submit: mutate,
  });

  // Re-sync the form to the server record whenever a displayed field changes
  // (e.g. a refetch after save). `useEffectEvent` reads the latest `event`/`form`
  // non-reactively, so the effect depends only on the fields that should trigger
  // a reset — not on `form`'s identity.
  const resetToEvent = useEffectEvent(() => {
    form.reset(getEventSettingsFormDefaults(event));
    clearPendingSubmission();
  });
  useEffect(() => {
    resetToEvent();
  }, [
    event.id,
    event.name,
    event.slug,
    event.timezone,
    event.description,
    event.location,
  ]);

  return {
    cancelSlugChange: cancelPendingSubmission,
    clearFieldFeedback,
    commitField,
    confirmSlugChange: confirmPendingSubmission,
    form,
    pendingSlugDecision:
      pendingSubmission?.field === "slug" ? pendingSubmission : null,
    resetField,
    savedField,
    savingField,
  };
};
