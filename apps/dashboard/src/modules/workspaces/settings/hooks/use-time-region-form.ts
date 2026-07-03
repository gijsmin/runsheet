import { useTranslation } from "@runsheet/i18n";
import { workspaceLocaleValues, z } from "@runsheet/validation";
import { useCallback, useEffect, useEffectEvent, useMemo } from "react";
import { useForm } from "react-hook-form";
import {
  type AutosaveFormSubmission,
  useAutosaveForm,
} from "@/components/form/use-autosave-form";
import { coerceAppError } from "@/lib/app-error";
import { zodResolver } from "@/lib/zod-resolver";
import { useUpdateWorkspace } from "@/modules/workspaces/settings/api/use-update-workspace";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import {
  getTimeRegionAutosaveDecision,
  mapTimeRegionError,
  type TimeRegionField,
  type TimeRegionFormValues,
  type TimeRegionUpdateInput,
  type WorkspaceLocaleValue,
} from "@/modules/workspaces/settings/lib/time-region-preferences";

type TimeRegionFormOptions = {
  readOnly?: boolean | undefined;
  workspace: WorkspaceSettingsRecord;
};

type TimeRegionSubmission = AutosaveFormSubmission<
  TimeRegionFormValues,
  TimeRegionField,
  TimeRegionUpdateInput
>;

const WORKSPACE_UPDATE_PERMISSION = "workspace.update";
const START_OF_WEEK_VALUES = ["SUNDAY", "MONDAY"] as const;

/** Owns React Hook Form setup and autosave mapping for Time & region. */
export const useTimeRegionForm = ({
  readOnly,
  workspace,
}: TimeRegionFormOptions) => {
  const t = useTranslation();
  const { mutate } = useUpdateWorkspace(workspace.id);
  const formSchema = useMemo(
    () =>
      z.object({
        defaultTimezone: z.string().trim().max(64).nullable(),
        defaultLocale: z.enum(workspaceLocaleValues).nullable(),
        startOfWeek: z.enum(START_OF_WEEK_VALUES).nullable(),
      }),
    [],
  );
  const form = useForm<TimeRegionFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getWorkspaceTimeRegionValues(workspace),
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const canUpdate =
    readOnly !== true &&
    workspace.permissions.includes(WORKSPACE_UPDATE_PERMISSION);

  const applyMutationError = useCallback(
    (caught: unknown) => {
      const appError = coerceAppError(caught);
      const mapped = mapTimeRegionError(appError);
      const message = t(mapped.messageKey);

      if (mapped.target === "field") {
        form.setError(mapped.field, {
          type: appError?.code ?? "UNKNOWN",
          message,
        });
        form.setFocus(mapped.field);
        return;
      }

      form.setError("root", {
        type: appError?.code ?? "UNKNOWN",
        message,
      });
    },
    [form, t],
  );

  const createSubmission = useCallback(
    ({
      field,
      values,
    }: {
      field: TimeRegionField;
      values: TimeRegionFormValues;
    }): TimeRegionSubmission => {
      const savedValues = getWorkspaceTimeRegionValues(workspace);
      const decision = getTimeRegionAutosaveDecision({
        draftValue: values[field],
        field,
        savedValue: savedValues[field],
      });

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
        value: decision.value,
      };
    },
    [workspace],
  );

  const { clearFieldFeedback, commitField, savedField, savingField } =
    useAutosaveForm<
      TimeRegionFormValues,
      TimeRegionField,
      TimeRegionUpdateInput,
      WorkspaceSettingsRecord
    >({
      createSubmission,
      enabled: canUpdate,
      form,
      getResultValues: getWorkspaceTimeRegionValues,
      getSavedValue: (field) => getWorkspaceTimeRegionValues(workspace)[field],
      onError: applyMutationError,
      submit: mutate,
    });

  // Re-sync to the server workspace when a displayed field changes; the reset
  // reads the latest `form`/`workspace` via `useEffectEvent`, so the effect
  // depends only on the trigger fields, not on `form`'s identity.
  const resetToWorkspace = useEffectEvent(() => {
    form.reset(getWorkspaceTimeRegionValues(workspace));
  });
  useEffect(() => {
    resetToWorkspace();
  }, [
    workspace.defaultLocale,
    workspace.defaultTimezone,
    workspace.id,
    workspace.startOfWeek,
  ]);

  return {
    canUpdate,
    clearFieldFeedback,
    commitField,
    form,
    savedField,
    savingField,
  };
};

const getWorkspaceTimeRegionValues = (
  workspace: WorkspaceSettingsRecord,
): TimeRegionFormValues => ({
  defaultTimezone: workspace.defaultTimezone,
  defaultLocale: isWorkspaceLocaleValue(workspace.defaultLocale)
    ? workspace.defaultLocale
    : null,
  startOfWeek: workspace.startOfWeek,
});

const isWorkspaceLocaleValue = (
  value: string | null,
): value is WorkspaceLocaleValue =>
  value !== null &&
  (workspaceLocaleValues as readonly string[]).includes(value);
