import { useTranslation } from "@runsheet/i18n";
import {
  eventDescriptionSchema,
  eventLocationSchema,
  eventNameSchema,
  eventSlugSchema,
  eventTimezoneSchema,
  z,
} from "@runsheet/validation";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  type AutosaveFormSubmission,
  useAutosaveForm,
} from "@/components/form/use-autosave-form";
import { isAppError } from "@/lib/app-error";
import {
  type FormErrorMessages,
  useFormErrorHandlers,
} from "@/lib/form-errors";
import { zodResolver } from "@/lib/zod-resolver";
import { useUpdateEvent } from "@/modules/events/api/use-update-event";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import {
  type EventSettingsField,
  type EventSettingsUpdateInput,
  getEventSettingsAutosaveDecision,
  getEventSettingsPostSaveAction,
} from "@/modules/events/lib/event-settings-autosave";

export type EventSettingsFormValues = {
  name: string;
  slug: string;
  timezone: string;
  description: string;
  location: string;
};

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

const SLUG_DIALOG_OPEN_DELAY_MS = 150;

const EVENT_SETTINGS_FORM_ERROR_MESSAGES: FormErrorMessages<EventSettingsFormValues> =
  {
    fallback: "events.settings.general.errors.unknown",
    fields: {
      name: { INVALID_INPUT: "events.settings.general.errors.nameInvalid" },
      slug: {
        INVALID_INPUT: "events.settings.general.errors.slugInvalid",
        SLUG_RESERVED: "events.settings.general.errors.slugReserved",
        SLUG_TAKEN: "events.settings.general.errors.slugTaken",
      },
      timezone: {
        INVALID_INPUT: "events.settings.general.errors.timezoneInvalid",
      },
      description: {
        INVALID_INPUT: "events.settings.general.errors.descriptionInvalid",
      },
      location: {
        INVALID_INPUT: "events.settings.general.errors.locationInvalid",
      },
    },
  };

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

  const formSchema = useMemo(
    () =>
      z.object({
        name: z.string().superRefine((value, context) => {
          if (eventNameSchema.safeParse(value).success) return;
          context.addIssue({
            code: "custom",
            message: t("events.settings.general.errors.nameInvalid"),
          });
        }),
        slug: z.string().superRefine((value, context) => {
          if (eventSlugSchema.safeParse(value.trim()).success) return;
          context.addIssue({
            code: "custom",
            message: t("events.settings.general.errors.slugInvalid"),
          });
        }),
        timezone: z.string().superRefine((value, context) => {
          if (eventTimezoneSchema.safeParse(value.trim()).success) return;
          context.addIssue({
            code: "custom",
            message: t("events.settings.general.errors.timezoneInvalid"),
          });
        }),
        description: z.string().superRefine((value, context) => {
          const trimmed = value.trim();
          const candidate = trimmed.length === 0 ? null : trimmed;
          if (eventDescriptionSchema.safeParse(candidate).success) return;
          context.addIssue({
            code: "custom",
            message: t("events.settings.general.errors.descriptionInvalid"),
          });
        }),
        location: z.string().superRefine((value, context) => {
          const trimmed = value.trim();
          const candidate = trimmed.length === 0 ? null : trimmed;
          if (eventLocationSchema.safeParse(candidate).success) return;
          context.addIssue({
            code: "custom",
            message: t("events.settings.general.errors.locationInvalid"),
          });
        }),
      }),
    [t],
  );

  const form = useForm<EventSettingsFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: event.name,
      slug: event.slug,
      timezone: event.timezone,
      description: event.description ?? "",
      location: event.location ?? "",
    },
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

  useEffect(() => {
    form.reset({
      name: event.name,
      slug: event.slug,
      timezone: event.timezone,
      description: event.description ?? "",
      location: event.location ?? "",
    });
    clearPendingSubmission();
  }, [
    clearPendingSubmission,
    form,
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

const getSavedValueForField = (
  event: ActiveEvent,
  field: EventSettingsField,
): string => {
  if (field === "description") return event.description ?? "";
  if (field === "location") return event.location ?? "";
  return event[field];
};
