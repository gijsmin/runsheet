import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { useCallback } from "react";
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import type { AppError, AppErrorCode } from "@/lib/app-error";
import { isAppError } from "@/lib/app-error";

type FormFieldName<TValues extends FieldValues> = FieldPath<TValues> & string;

export type CustomFormError = {
  type: string;
  message: string;
  title?: string | undefined;
  errorCode?: string | undefined;
  alertVariant?: "error" | "warning" | "success" | undefined;
};

export type FormErrorMessages<TValues extends FieldValues> = {
  codes?: Partial<Record<AppErrorCode, TranslationKey>> | undefined;
  fallback?: TranslationKey | undefined;
  fields?:
    | Partial<
        Record<
          FormFieldName<TValues>,
          Partial<Record<AppErrorCode, TranslationKey>>
        >
      >
    | undefined;
};

type FormErrorTarget<TValues extends FieldValues> = {
  getValues: () => TValues;
  setError: (
    name: FormFieldName<TValues> | "root",
    error: CustomFormError,
  ) => void;
  setFocus?: ((name: FormFieldName<TValues>) => void) | undefined;
};

/** Maps server-side field paths to the visible dashboard form field names. */
const FIELD_ALIASES: Record<string, string> = {
  firstName: "fullName",
  lastName: "fullName",
};

/** Maps an application error code to the dashboard form error copy. */
export const appErrorToFormError = (
  error: AppError | null | undefined,
  t: (key: TranslationKey) => string,
  options: {
    field?: string | undefined;
    messages?: FormErrorMessages<FieldValues> | undefined;
  } = {},
): CustomFormError => {
  const type = error?.code ?? "UNKNOWN";
  const overrideKey = getFormErrorMessageKey({
    code: type,
    field: options.field,
    messages: options.messages,
  });

  if (overrideKey) {
    return formError(type, t(overrideKey));
  }

  switch (error?.code) {
    case "INVALID_CREDENTIALS":
      return formError(type, t("auth.login.invalidCredentialsBody"), {
        title: t("auth.login.invalidCredentialsTitle"),
        errorCode: type,
      });
    case "EMAIL_NOT_VERIFIED":
      return formError(type, t("auth.login.emailNotVerifiedBody"), {
        title: t("auth.login.emailNotVerifiedTitle"),
        alertVariant: "warning",
        errorCode: type,
      });
    case "EMAIL_ALREADY_IN_USE":
      return formError(type, t("auth.register.emailAlreadyInUse"));
    case "SLUG_RESERVED":
      return formError(type, t("workspaces.create.errors.slugReserved"));
    case "SLUG_TAKEN":
      return formError(type, t("workspaces.create.errors.slugTaken"));
    default:
      return formError(type, t("errors.generic"));
  }
};

/** Applies a typed application error to a React Hook Form field or form root. */
export const applyAppErrorToForm = <TValues extends FieldValues>({
  error,
  form,
  messages,
  t,
}: {
  error: AppError | null | undefined;
  form: FormErrorTarget<TValues>;
  messages?: FormErrorMessages<TValues> | undefined;
  t: (key: TranslationKey) => string;
}): void => {
  const field = resolveField(error?.path, getAllowedFields(form.getValues()));
  const formErrorValue = appErrorToFormError(error, t, {
    field,
    messages: messages as FormErrorMessages<FieldValues> | undefined,
  });

  if (field) {
    form.setError(field, toFieldError(formErrorValue));
    form.setFocus?.(field);
    return;
  }

  form.setError("root", formErrorValue);
};

/** Runs a form submit callback and maps thrown AppErrors back into form state. */
export const handleServerFormSubmit = async <TValues extends FieldValues>({
  values,
  onSubmit,
  form,
  messages,
  t,
}: {
  values: TValues;
  onSubmit: (values: TValues) => Promise<unknown>;
  form: FormErrorTarget<TValues>;
  messages?: FormErrorMessages<TValues> | undefined;
  t: (key: TranslationKey) => string;
}): Promise<void> => {
  try {
    await onSubmit(values);
  } catch (error) {
    applyAppErrorToForm<TValues>({
      error: isAppError(error) ? error : null,
      form,
      messages,
      t,
    });
  }
};

/** Provides submit wrappers that translate server errors into form errors. */
export const useFormErrorHandlers = () => {
  const t = useTranslation();

  const handleServerErrors = useCallback(
    <TValues extends FieldValues>(
      form: UseFormReturn<TValues>,
      onSubmit: (values: TValues) => Promise<unknown>,
      options: { messages?: FormErrorMessages<TValues> | undefined } = {},
    ) =>
      async (values: TValues) =>
        handleServerFormSubmit<TValues>({
          values,
          onSubmit,
          form: {
            getValues: form.getValues,
            setError: (name, error) => form.setError(name, error),
            setFocus: form.setFocus,
          },
          messages: options.messages,
          t,
        }),
    [t],
  );

  const applyServerError = useCallback(
    <TValues extends FieldValues>(
      form: UseFormReturn<TValues>,
      error: AppError | null | undefined,
      options: { messages?: FormErrorMessages<TValues> | undefined } = {},
    ) => {
      applyAppErrorToForm<TValues>({
        error,
        form: {
          getValues: form.getValues,
          setError: (name, formErrorValue) =>
            form.setError(name, formErrorValue),
          setFocus: form.setFocus,
        },
        messages: options.messages,
        t,
      });
    },
    [t],
  );

  return { applyServerError, handleServerErrors };
};

const formError = (
  type: AppErrorCode,
  message: string,
  options: Omit<CustomFormError, "type" | "message"> = {},
): CustomFormError => ({
  type,
  message,
  ...options,
});

const toFieldError = (error: CustomFormError): CustomFormError => ({
  type: error.type,
  message: error.message,
});

const getFormErrorMessageKey = ({
  code,
  field,
  messages,
}: {
  code: AppErrorCode;
  field?: string | undefined;
  messages?: FormErrorMessages<FieldValues> | undefined;
}): TranslationKey | undefined => {
  const fieldMessages = field ? messages?.fields?.[field] : undefined;
  return fieldMessages?.[code] ?? messages?.codes?.[code] ?? messages?.fallback;
};

const resolveField = <TValues extends FieldValues>(
  path: string[] | undefined,
  allowedFields: ReadonlySet<FormFieldName<TValues>>,
): FormFieldName<TValues> | undefined => {
  if (!path || path.length === 0) return undefined;

  const candidates = [path.join("."), ...[...path].reverse()];
  for (const raw of candidates) {
    const aliased = FIELD_ALIASES[raw] ?? raw;
    const field = aliased as FormFieldName<TValues>;
    if (allowedFields.has(field)) return field;
  }
  return undefined;
};

const getAllowedFields = <TValues extends FieldValues>(
  values: TValues,
): ReadonlySet<FormFieldName<TValues>> =>
  new Set(collectFieldPaths(values) as Array<FormFieldName<TValues>>);

const collectFieldPaths = (value: unknown, prefix = ""): string[] => {
  if (!isPlainObject(value)) return prefix ? [prefix] : [];

  const paths: string[] = [];
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    paths.push(path);
    paths.push(...collectFieldPaths(child, path));
  }
  return paths;
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
