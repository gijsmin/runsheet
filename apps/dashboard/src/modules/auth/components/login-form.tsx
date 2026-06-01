import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { FieldGroup } from "@runsheet/ui/components/ui/field";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { z } from "@runsheet/validation";
import { getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { LockIcon, MailIcon } from "lucide-react";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import { AppError } from "@/lib/app-error";
import { pickPostAuthDestination, safeNextPath } from "@/lib/safe-next";
import { zodResolver } from "@/lib/zod-resolver";
import { useLogin } from "@/modules/auth/api/use-login";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import { AuthInputField } from "@/modules/auth/components/auth-input-field";
import { FormDivider } from "@/modules/auth/components/form-divider";
import { GoogleOAuthButton } from "@/modules/auth/components/google-oauth-button";
import { RunsheetMark } from "@/modules/auth/components/runsheet-mark";

type LoginFormValues = {
  email: string;
  password: string;
};

type TranslateFn = ReturnType<typeof useTranslation>;

/** Sign-in form composed directly by the `/login` route. */
export const LoginForm = () => {
  const t = useTranslation();
  const router = useRouter();
  const search = routeApi.useSearch();
  const { login, fetching } = useLogin();

  const loginFormSchema = useMemo(() => createLoginFormSchema(t), [t]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: import.meta.env.DEV
      ? { email: "admin@runsheet.events", password: "Password123!" }
      : { email: "", password: "" },
    shouldFocusError: true,
  });

  const safeNext = safeNextPath(search.next ?? null);

  const onSubmit = async (values: LoginFormValues) => {
    const result = await login(values);
    if (!result) {
      throw new AppError({
        code: "UNKNOWN",
        message: t("errors.generic"),
      });
    }
    router.history.push(pickPostAuthDestination(safeNext));
  };

  const isSubmitting = fetching || form.formState.isSubmitting;

  return (
    <AuthCard dataRoute="login">
      <Form form={form} onSubmit={onSubmit} className="flex flex-col">
        <RunsheetMark size="md" className="mb-5 hidden sm:inline-flex" />

        <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
          {t("auth.login.title")}
        </h1>
        <p className="mt-2 mb-5 text-sm leading-body text-text-3">
          {t("auth.login.subtitle")}
        </p>

        <FieldGroup className="gap-4">
          <AuthInputField
            control={form.control}
            name="email"
            id="login-email"
            label={t("auth.login.emailLabel")}
            icon={<MailIcon aria-hidden="true" />}
            type="email"
            autoComplete="email"
            placeholder={t("auth.login.emailPlaceholder")}
          />

          <AuthInputField
            control={form.control}
            name="password"
            id="login-password"
            label={t("auth.login.passwordLabel")}
            icon={<LockIcon aria-hidden="true" />}
            type="password"
            autoComplete="current-password"
            placeholder={t("auth.login.passwordPlaceholder")}
            labelEnd={
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-auth-link hover:text-auth-link-hover"
              >
                {t("auth.login.forgotPassword")}
              </Link>
            }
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
              {t("auth.login.submitting")}
            </>
          ) : (
            t("auth.login.submit")
          )}
        </Button>

        <FormDivider label={t("auth.or")} />
        <GoogleOAuthButton
          intent="sign_in"
          next={safeNext}
          className="w-full"
        />

        <AuthFooter>
          <div className="text-center">
            <span className="text-text-3">
              {t("auth.login.newHere")}{" "}
              <Link
                to="/register"
                search={safeNext ? { next: safeNext } : {}}
                className="font-medium text-auth-link hover:text-auth-link-hover"
              >
                {t("auth.login.createAccount")}
              </Link>
            </span>
          </div>
        </AuthFooter>
      </Form>
    </AuthCard>
  );
};

// Local form schema with user-friendly messages. The API still validates
// against `loginInputSchema` server-side; this is form UX only.
const createLoginFormSchema = (t: TranslateFn) =>
  z.object({
    email: z.string().trim().email(t("auth.login.invalidEmail")),
    password: z.string().min(1, t("auth.login.passwordRequired")),
  });

const routeApi = getRouteApi("/_auth/login");
