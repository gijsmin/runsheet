import { useTranslation } from "@runsheet/i18n";
import {
  workspaceNameSchema,
  workspaceSlugSchema,
  z,
} from "@runsheet/validation";
import { useNavigate } from "@tanstack/react-router";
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
import { writeLastWorkspaceSlug } from "@/lib/storage";
import { zodResolver } from "@/lib/zod-resolver";
import { useUpdateWorkspace } from "@/modules/workspaces/settings/api/use-update-workspace";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import {
  getWorkspaceSettingsAutosaveDecision,
  type WorkspaceSettingsField,
  type WorkspaceSettingsUpdateInput,
} from "@/modules/workspaces/settings/lib/workspace-settings-autosave";

export type WorkspaceSettingsFormValues = {
  name: string;
  slug: string;
};

type WorkspaceSettingsFormOptions = {
  readOnly?: boolean | undefined;
  workspace: WorkspaceSettingsRecord;
};

type WorkspaceSettingsSubmission = AutosaveFormSubmission<
  WorkspaceSettingsFormValues,
  WorkspaceSettingsField,
  WorkspaceSettingsUpdateInput
>;

const WORKSPACE_UPDATE_PERMISSION = "workspace.update";
const SLUG_DIALOG_OPEN_DELAY_MS = 150;

const WORKSPACE_SETTINGS_FORM_ERROR_MESSAGES: FormErrorMessages<WorkspaceSettingsFormValues> =
  {
    fallback: "workspaceSettings.errors.unknown",
    fields: {
      name: {
        INVALID_INPUT: "workspaceSettings.errors.nameInvalid",
      },
      slug: {
        INVALID_INPUT: "workspaceSettings.errors.slugInvalid",
        SLUG_RESERVED: "workspaceSettings.errors.slugReserved",
        SLUG_TAKEN: "workspaceSettings.errors.slugTaken",
      },
    },
  };

/** Owns React Hook Form setup and workspace-specific autosave mapping. */
export const useWorkspaceSettingsForm = ({
  readOnly,
  workspace,
}: WorkspaceSettingsFormOptions) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { applyServerError } = useFormErrorHandlers();
  const { mutate } = useUpdateWorkspace(workspace.id);
  const formSchema = useMemo(
    () =>
      z.object({
        name: z.string().superRefine((value, context) => {
          if (workspaceNameSchema.safeParse(value).success) return;
          context.addIssue({
            code: "custom",
            message: t("workspaceSettings.errors.nameInvalid"),
          });
        }),
        slug: z.string().superRefine((value, context) => {
          if (workspaceSlugSchema.safeParse(value.trim()).success) return;
          context.addIssue({
            code: "custom",
            message: t("workspaceSettings.errors.slugInvalid"),
          });
        }),
      }),
    [t],
  );
  const form = useForm<WorkspaceSettingsFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: workspace.name,
      slug: workspace.slug,
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const canUpdate =
    readOnly !== true &&
    workspace.permissions.includes(WORKSPACE_UPDATE_PERMISSION);

  const applyMutationError = useCallback(
    (caught: unknown) => {
      applyServerError(form, isAppError(caught) ? caught : null, {
        messages: WORKSPACE_SETTINGS_FORM_ERROR_MESSAGES,
      });
    },
    [applyServerError, form],
  );

  const createSubmission = useCallback(
    ({
      field,
      values,
    }: {
      field: WorkspaceSettingsField;
      values: WorkspaceSettingsFormValues;
    }): WorkspaceSettingsSubmission => {
      const decision = getWorkspaceSettingsAutosaveDecision({
        draftValue: values[field],
        field,
        savedValue: workspace[field],
      });

      if (decision.kind === "invalid") {
        return {
          field,
          kind: "invalid",
          message: t(decision.messageKey),
        };
      }

      if (decision.kind === "noop") {
        return {
          field,
          kind: "noop",
          value: decision.value,
        };
      }

      return {
        field,
        input: decision.input,
        kind: "submit",
        requiresConfirmation: field === "slug",
        value: decision.value,
      };
    },
    [t, workspace],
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
    WorkspaceSettingsFormValues,
    WorkspaceSettingsField,
    WorkspaceSettingsUpdateInput,
    WorkspaceSettingsRecord
  >({
    confirmationDelayMs: SLUG_DIALOG_OPEN_DELAY_MS,
    createSubmission,
    enabled: canUpdate,
    form,
    getResultValues: (updated) => ({
      name: updated.name,
      slug: updated.slug,
    }),
    getSavedValue: (field) => workspace[field],
    onError: applyMutationError,
    onSaved: async ({ field, result }) => {
      if (field === "slug" && result.slug !== workspace.slug) {
        writeLastWorkspaceSlug(result.slug);
        toast.success(t("workspaceSettings.identity.slug.changed"));
        await navigate({
          to: "/$workspaceSlug/settings",
          params: { workspaceSlug: result.slug },
          replace: true,
        });
      }
    },
    submit: mutate,
  });

  useEffect(() => {
    form.reset({ name: workspace.name, slug: workspace.slug });
    clearPendingSubmission();
  }, [
    clearPendingSubmission,
    form,
    workspace.id,
    workspace.name,
    workspace.slug,
  ]);

  return {
    canUpdate,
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
