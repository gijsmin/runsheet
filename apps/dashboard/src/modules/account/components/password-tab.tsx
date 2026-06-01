import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { Controller, useForm, useFormContext } from "react-hook-form";
import { toast } from "sonner";
import { Form } from "@/components/form/form";
import { coerceAppError } from "@/lib/app-error";
import { useChangePassword } from "@/modules/account/api/use-change-password";
import {
  buildChangePasswordInput,
  type ChangePasswordValues,
  defaultChangePasswordValues,
  mapChangePasswordError,
  validateChangePasswordDraft,
} from "@/modules/account/lib/password-change-form";

/** Account dialog Password tab with authenticated password-change form. */
export const PasswordTab = () => {
  const t = useTranslation();
  const { changePassword, fetching } = useChangePassword();
  const form = useForm<ChangePasswordValues>({
    defaultValues: defaultChangePasswordValues(),
    shouldFocusError: true,
  });

  const onSubmit = async (values: ChangePasswordValues) => {
    const validated = validateChangePasswordDraft(values);
    if (!validated.success) {
      form.setError(validated.field, {
        type: "manual",
        message: t(validated.messageKey),
      });
      return;
    }

    try {
      await changePassword(buildChangePasswordInput(values));
      form.reset(defaultChangePasswordValues());
      toast.success(t("account.password.success.otherDevicesSignedOut"));
    } catch (error) {
      const mapped = mapChangePasswordError(coerceAppError(error));
      form.setError(mapped.field, {
        type: "server",
        message: t(mapped.messageKey),
      });
    }
  };

  const isSubmitting = fetching || form.formState.isSubmitting;

  return (
    <section
      aria-labelledby="account-password-heading"
      className="space-y-5 px-7 py-6"
    >
      <header className="space-y-1">
        <h2
          id="account-password-heading"
          className="text-heading font-semibold leading-7 tracking-tight text-foreground"
        >
          {t("account.tabs.password.label")}
        </h2>
        <p className="text-xs leading-5 text-text-3">
          {t("account.tabs.password.subtitle")}
        </p>
      </header>

      <Form form={form} onSubmit={onSubmit} className="max-w-[540px] space-y-5">
        <FieldGroup className="gap-4">
          <PasswordField
            name="currentPassword"
            id="account-current-password"
            label={t("account.password.current.label")}
            autoComplete="current-password"
          />
          <PasswordField
            name="newPassword"
            id="account-new-password"
            label={t("account.password.new.label")}
            autoComplete="new-password"
            description={t("account.password.new.helper")}
          />
          <PasswordField
            name="confirmPassword"
            id="account-confirm-password"
            label={t("account.password.confirm.label")}
            autoComplete="new-password"
          />

          <Controller
            name="signOutOtherSessions"
            control={form.control}
            render={({ field }) => (
              <Field orientation="horizontal" className="items-start">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) =>
                    field.onChange(checked === true)
                  }
                  aria-describedby="account-sign-out-other-sessions-helper"
                />
                <FieldContent>
                  <FieldLabel className="text-sm font-medium text-text-2">
                    {t("account.password.signOutOtherSessions.label")}
                  </FieldLabel>
                  <FieldDescription id="account-sign-out-other-sessions-helper">
                    {t("account.password.signOutOtherSessions.helper")}
                  </FieldDescription>
                </FieldContent>
              </Field>
            )}
          />
        </FieldGroup>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" />
              {t("account.password.submitting")}
            </>
          ) : (
            t("account.password.submit")
          )}
        </Button>
      </Form>
    </section>
  );
};

const PasswordField = ({
  name,
  id,
  label,
  autoComplete,
  description,
}: {
  name: "currentPassword" | "newPassword" | "confirmPassword";
  id: string;
  label: string;
  autoComplete: string;
  description?: string | undefined;
}) => {
  const { control } = useFormContext<ChangePasswordValues>();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const descriptionId = description ? `${id}-description` : undefined;
        const errorId = fieldState.invalid ? `${id}-error` : undefined;
        const describedBy = [descriptionId, errorId].filter(Boolean).join(" ");
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel
              htmlFor={id}
              className="text-xs font-medium text-text-2"
            >
              {label}
            </FieldLabel>
            <Input
              {...field}
              id={id}
              type="password"
              autoComplete={autoComplete}
              aria-invalid={fieldState.invalid}
              aria-describedby={describedBy || undefined}
            />
            {description ? (
              <FieldDescription id={descriptionId}>
                {description}
              </FieldDescription>
            ) : null}
            <FieldError id={errorId} errors={[fieldState.error]} />
          </Field>
        );
      }}
    />
  );
};
