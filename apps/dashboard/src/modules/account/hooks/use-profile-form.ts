import { useTranslation } from "@runsheet/i18n";
import { z } from "@runsheet/validation";
import { useCallback, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import {
  type FormErrorMessages,
  useFormErrorHandlers,
} from "@/lib/form-errors";
import { zodResolver } from "@/lib/zod-resolver";
import { useRequestEmailChange } from "@/modules/account/api/use-request-email-change";
import { useUpdateMe } from "@/modules/account/api/use-update-me";
import { useViewer, type Viewer } from "@/modules/account/api/use-viewer";
import {
  ACCOUNT_FALLBACK_ERROR_KEY,
  ACCOUNT_FIELD_ERROR_KEYS,
  mapAccountError,
  mapRequestEmailChangeError,
} from "@/modules/account/lib/account-error-map";
import {
  buildProfileUpdateInput,
  isEmailDirty,
} from "@/modules/account/lib/profile-form-helpers";
import { getTimezoneOptionSet } from "@/modules/account/lib/timezone-options";

export type ProfileFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  language: "EN";
  timezone: string;
};

const PROFILE_FORM_ERROR_MESSAGES: FormErrorMessages<ProfileFormValues> = {
  fallback: ACCOUNT_FALLBACK_ERROR_KEY,
  fields: {
    firstName: { INVALID_INPUT: ACCOUNT_FIELD_ERROR_KEYS.firstName },
    lastName: { INVALID_INPUT: ACCOUNT_FIELD_ERROR_KEYS.lastName },
    timezone: { INVALID_INPUT: ACCOUNT_FIELD_ERROR_KEYS.timezone },
  },
};

const toFormValues = (viewer: Viewer): ProfileFormValues => ({
  firstName: viewer.firstName ?? "",
  lastName: viewer.lastName ?? "",
  email: viewer.email,
  language: (viewer.language ?? "EN") as "EN",
  timezone: viewer.timezone ?? "",
});

const valuesEqual = (a: ProfileFormValues, b: ProfileFormValues): boolean =>
  a.firstName === b.firstName &&
  a.lastName === b.lastName &&
  a.email === b.email &&
  a.language === b.language &&
  a.timezone === b.timezone;

/**
 * React Hook Form wiring for the Profile tab. Single explicit Save flow:
 * dirty fields go to `updateMe`, a changed email goes to `requestEmailChange`.
 *
 * RHF owns all baseline state — `form.reset(next)` updates its defaults so
 * subsequent `form.reset()` (Cancel) reverts to the latest saved snapshot,
 * and `form.formState.isDirty` / `isSubmitting` drive footer visibility.
 * Identity changes (viewer.id) are handled by the parent `key={viewer.id}`
 * which remounts this hook.
 */
export const useProfileForm = (viewer: Viewer) => {
  const t = useTranslation();
  const { applyServerError } = useFormErrorHandlers();
  const { mutate: updateMe } = useUpdateMe();
  const { requestEmailChange } = useRequestEmailChange();
  const { refetch } = useViewer();
  // getTimezoneOptionSet is module-memoized; no useMemo needed.
  const timezoneAllowed = getTimezoneOptionSet();

  const schema = useMemo(
    () =>
      z.object({
        firstName: z.string().max(120, t("account.errors.nameTooLong")),
        lastName: z.string().max(120, t("account.errors.nameTooLong")),
        email: z
          .string()
          .trim()
          .email(t("account.profile.email.change.errors.invalidEmail"))
          .max(254),
        language: z.enum(["EN"]),
        timezone: z.string().refine(
          (value) => {
            const trimmed = value.trim();
            return trimmed === "" || timezoneAllowed.has(trimmed);
          },
          { message: t("account.errors.timezoneInvalid") },
        ),
      }),
    [t, timezoneAllowed],
  );

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(viewer),
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  // Out-of-band viewer refresh (e.g. avatar upload) on the same identity —
  // reset to the new snapshot only when pristine so in-progress edits are
  // never wiped.
  useEffect(() => {
    if (form.formState.isDirty) return;
    const next = toFormValues(viewer);
    if (valuesEqual(form.getValues(), next)) return;
    form.reset(next);
  }, [form, viewer]);

  const onSubmit = useCallback(
    async (values: ProfileFormValues) => {
      const profileInput = buildProfileUpdateInput(
        values,
        form.formState.dirtyFields,
      );
      const profileChanged = Object.keys(profileInput).length > 0;
      const emailChanged = isEmailDirty(values, viewer);

      // No meaningful change after normalization — silent reset to defaults.
      if (!profileChanged && !emailChanged) {
        form.reset();
        return;
      }

      // Fallback baseline for profile fields when only the email changed.
      let nextProfile: Pick<
        ProfileFormValues,
        "firstName" | "lastName" | "language" | "timezone"
      > = {
        firstName: form.getValues("firstName"),
        lastName: form.getValues("lastName"),
        language: form.getValues("language"),
        timezone: form.getValues("timezone"),
      };

      if (profileChanged) {
        try {
          const updated = await updateMe(profileInput);
          if (updated) {
            nextProfile = {
              firstName: updated.firstName ?? "",
              lastName: updated.lastName ?? "",
              language: (updated.language ?? "EN") as "EN",
              timezone: updated.timezone ?? "",
            };
          }
        } catch (caught) {
          const appError = coerceAppError(caught);
          applyServerError(form, appError, {
            messages: PROFILE_FORM_ERROR_MESSAGES,
          });
          toast.error(t(mapAccountError(appError)));
          return;
        }
      }

      if (emailChanged) {
        try {
          await requestEmailChange(values.email.trim());
        } catch (caught) {
          const appError = coerceAppError(caught);
          const mapped = mapRequestEmailChangeError(appError);
          const target = mapped.field === "newEmail" ? "email" : "root";
          form.setError(target, {
            type: appError?.code ?? "UNKNOWN",
            message: t(mapped.messageKey),
          });
          if (target === "email") form.setFocus("email");
          return;
        }
      }

      await refetch({ requestPolicy: "network-only" });
      form.reset({ ...nextProfile, email: viewer.email });

      toast.success(
        emailChanged
          ? t("account.profile.email.change.requestSentToast")
          : t("account.profile.savedToast"),
      );
    },
    [applyServerError, form, refetch, requestEmailChange, t, updateMe, viewer],
  );

  const cancel = useCallback(() => form.reset(), [form]);

  return {
    cancel,
    form,
    isSubmitting: form.formState.isSubmitting,
    onSubmit,
  };
};
