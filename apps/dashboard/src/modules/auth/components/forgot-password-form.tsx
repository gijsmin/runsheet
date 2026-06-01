import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { FieldGroup } from "@runsheet/ui/components/ui/field";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, MailIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import { coerceAppError } from "@/lib/app-error";
import { useRequestPasswordReset } from "@/modules/auth/api/use-request-password-reset";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import { AuthInputField } from "@/modules/auth/components/auth-input-field";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";
import {
  canResendForgotPassword,
  mapPasswordResetError,
  validateForgotPasswordDraft,
} from "@/modules/auth/lib/password-reset-form";

type ForgotPasswordFormValues = {
  email: string;
};

/** Forgot-password form backed by the enumeration-safe API mutation. */
export const ForgotPasswordForm = () => {
  const t = useTranslation();
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const { fetching, requestPasswordReset } = useRequestPasswordReset();
  const form = useForm<ForgotPasswordFormValues>({
    defaultValues: { email: "" },
    shouldFocusError: true,
  });

  const resendState = canResendForgotPassword(sentAt);
  const onSubmit = async (values: ForgotPasswordFormValues) => {
    const resend = canResendForgotPassword(sentAt);
    if (!resend.allowed) {
      form.setError("root", {
        type: "cooldown",
        message: t("auth.forgotPassword.errors.cooldown", {
          seconds: resend.remainingSeconds,
        }),
      });
      return;
    }

    const validated = validateForgotPasswordDraft(values);
    if (!validated.success) {
      form.setError(validated.field as "email", {
        type: "manual",
        message: t(validated.messageKey),
      });
      return;
    }

    try {
      await requestPasswordReset({ email: validated.email });
      setSentEmail(validated.email);
      setSentAt(Date.now());
      form.reset({ email: "" });
    } catch (error) {
      const appError = coerceAppError(error);
      form.setError("root", {
        type: appError?.code ?? "UNKNOWN",
        message: t(mapPasswordResetError(appError)),
      });
    }
  };

  if (sentEmail) {
    return (
      <AuthCard dataRoute="forgot-password">
        <StatusFeedbackCard
          icon={<MailIcon className="size-6" />}
          tone="success"
          title={t("auth.forgotPassword.sent.title")}
          body={t("auth.forgotPassword.sent.body", { email: sentEmail })}
          primaryCta={{
            label: (
              <>
                <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
                {t("auth.forgotPassword.backToSignIn")}
              </>
            ),
            to: "/login",
          }}
          helper={
            resendState.allowed ? (
              <button
                type="button"
                className="font-medium text-auth-link hover:text-auth-link-hover"
                onClick={() => {
                  setSentEmail(null);
                  form.setValue("email", sentEmail);
                }}
              >
                {t("auth.forgotPassword.sent.tryDifferentEmail")}
              </button>
            ) : (
              <span>
                {t("auth.forgotPassword.sent.resendCooldown", {
                  seconds: resendState.remainingSeconds,
                })}
              </span>
            )
          }
        />
      </AuthCard>
    );
  }

  const isSubmitting = fetching || form.formState.isSubmitting;

  return (
    <AuthCard dataRoute="forgot-password">
      <Form form={form} onSubmit={onSubmit} className="flex flex-col">
        <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
          {t("auth.forgotPassword.title")}
        </h1>
        <p className="mt-2 mb-5 text-sm leading-body text-text-3">
          {t("auth.forgotPassword.body")}
        </p>

        <FieldGroup className="gap-4">
          <AuthInputField
            control={form.control}
            name="email"
            id="forgot-password-email"
            label={t("auth.forgotPassword.emailLabel")}
            icon={<MailIcon aria-hidden="true" />}
            type="email"
            autoComplete="email"
            placeholder={t("auth.forgotPassword.emailPlaceholder")}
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
              {t("auth.forgotPassword.submitting")}
            </>
          ) : (
            t("auth.forgotPassword.submit")
          )}
        </Button>

        <AuthFooter>
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-medium text-auth-link hover:text-auth-link-hover"
          >
            <ChevronLeftIcon className="size-3.5" aria-hidden="true" />
            {t("auth.forgotPassword.backToSignIn")}
          </Link>
        </AuthFooter>
      </Form>
    </AuthCard>
  );
};
