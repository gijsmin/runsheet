import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { FieldGroup } from "@runsheet/ui/components/ui/field";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { ChevronLeftIcon, LockIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Form } from "@/components/form/form";
import { coerceAppError } from "@/lib/app-error";
import { useResetPassword } from "@/modules/auth/api/use-reset-password";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthInputField } from "@/modules/auth/components/auth-input-field";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";
import {
  mapPasswordResetError,
  validateResetPasswordDraft,
} from "@/modules/auth/lib/password-reset-form";

type ResetPasswordFormValues = {
  newPassword: string;
  confirmPassword: string;
};

/** Reset-password form backed by the one-time token API mutation. */
export const ResetPasswordForm = () => {
  const t = useTranslation();
  const router = useRouter();
  const { token } = routeApi.useSearch();
  const { fetching, resetPassword } = useResetPassword();
  const form = useForm<ResetPasswordFormValues>({
    defaultValues: { newPassword: "", confirmPassword: "" },
    shouldFocusError: true,
  });

  if (!token) {
    return (
      <AuthCard dataRoute="reset-password">
        <StatusFeedbackCard
          icon={<LockIcon className="size-6" />}
          tone="danger"
          title={t("auth.resetPassword.errors.missingTokenTitle")}
          body={t("auth.resetPassword.errors.missingToken")}
          ctaVariant="outline"
          alert
          primaryCta={{
            label: t("auth.resetPassword.requestNewLink"),
            to: "/forgot-password",
          }}
        />
      </AuthCard>
    );
  }

  const onSubmit = async (values: ResetPasswordFormValues) => {
    const validated = validateResetPasswordDraft({ token, ...values });
    if (!validated.success) {
      const field =
        validated.field === "token"
          ? "root"
          : (validated.field as keyof ResetPasswordFormValues);
      form.setError(field, {
        type: "manual",
        message: t(validated.messageKey),
      });
      return;
    }

    try {
      await resetPassword({
        token: validated.token,
        newPassword: validated.newPassword,
      });
      toast.success(t("auth.resetPassword.success.toast"));
      await router.navigate({ to: "/login", replace: true });
    } catch (error) {
      const appError = coerceAppError(error);
      const key = mapPasswordResetError(appError);
      form.setError(
        appError?.path?.[0] === "newPassword" ? "newPassword" : "root",
        {
          type: appError?.code ?? "UNKNOWN",
          message: t(key),
        },
      );
    }
  };

  const isSubmitting = fetching || form.formState.isSubmitting;

  return (
    <AuthCard dataRoute="reset-password">
      <Form form={form} onSubmit={onSubmit} className="flex flex-col">
        <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
          {t("auth.resetPassword.title")}
        </h1>
        <p className="mt-2 mb-5 text-sm leading-body text-text-3">
          {t("auth.resetPassword.body")}
        </p>
        <FieldGroup className="gap-4">
          <AuthInputField
            control={form.control}
            name="newPassword"
            id="reset-password-new"
            label={t("auth.resetPassword.newPasswordLabel")}
            icon={<LockIcon aria-hidden="true" />}
            type="password"
            autoComplete="new-password"
            placeholder={t("auth.resetPassword.newPasswordPlaceholder")}
            description={t("auth.resetPassword.passwordHelper")}
          />
          <AuthInputField
            control={form.control}
            name="confirmPassword"
            id="reset-password-confirm"
            label={t("auth.resetPassword.confirmPasswordLabel")}
            icon={<LockIcon aria-hidden="true" />}
            type="password"
            autoComplete="new-password"
            placeholder={t("auth.resetPassword.confirmPasswordPlaceholder")}
          />
        </FieldGroup>
        <Button
          type="submit"
          variant="default"
          size="lg"
          disabled={isSubmitting}
          className="mt-4 w-full font-medium"
        >
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" />
              {t("auth.resetPassword.submitting")}
            </>
          ) : (
            t("auth.resetPassword.submit")
          )}
        </Button>
        <div className="mt-5 text-center text-xs text-text-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-medium text-auth-link hover:text-auth-link-hover"
          >
            <ChevronLeftIcon className="size-3.5" aria-hidden="true" />
            {t("auth.forgotPassword.backToSignIn")}
          </Link>
        </div>
      </Form>
    </AuthCard>
  );
};

const routeApi = getRouteApi("/_auth/reset-password");
