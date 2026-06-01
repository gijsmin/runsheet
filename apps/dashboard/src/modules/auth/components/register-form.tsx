import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { FieldGroup } from "@runsheet/ui/components/ui/field";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { newPasswordSchema, z } from "@runsheet/validation";
import { getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { LockIcon, MailIcon, UserIcon } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import { AppError } from "@/lib/app-error";
import { pickPostAuthDestination, safeNextPath } from "@/lib/safe-next";
import { zodResolver } from "@/lib/zod-resolver";
import { useRegister } from "@/modules/auth/api/use-register";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import { AuthInputField } from "@/modules/auth/components/auth-input-field";
import { FormDivider } from "@/modules/auth/components/form-divider";
import { GoogleOAuthButton } from "@/modules/auth/components/google-oauth-button";
import { RunsheetMark } from "@/modules/auth/components/runsheet-mark";
import { parseFullName } from "@/modules/auth/lib/parse-full-name";
import { useInvitationByToken } from "@/modules/invite/api/use-invitation-by-token";
import { readInviteTokenFromNext } from "@/modules/invite/lib/next-token";

type RegisterFormValues = {
  fullName: string;
  email: string;
  password: string;
};

type TranslateFn = ReturnType<typeof useTranslation>;

/** Sign-up form composed directly by the `/register` route. */
export const RegisterForm = () => {
  const t = useTranslation();
  const router = useRouter();
  const search = routeApi.useSearch();
  const { register, fetching } = useRegister();
  const signUpFormSchema = useMemo(() => createRegisterFormSchema(t), [t]);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { fullName: "", email: "", password: "" },
    shouldFocusError: true,
  });

  const safeNext = safeNextPath(search.next ?? null);
  const inviteToken = readInviteTokenFromNext(safeNext);
  const { invitation, fetching: fetchingInvitation } =
    useInvitationByToken(inviteToken);
  const showInvitationBanner = inviteToken !== null;

  useEffect(() => {
    if (!invitation) return;
    form.setValue("email", invitation.email, {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: true,
    });
    form.clearErrors("email");
  }, [form, invitation]);

  const onSubmit = async (values: RegisterFormValues) => {
    const { firstName, lastName } = parseFullName(values.fullName);
    const result = await register({
      email: values.email,
      password: values.password,
      firstName,
      lastName,
    });
    if (!result) {
      throw new AppError({
        code: "UNKNOWN",
        message: t("errors.generic"),
      });
    }
    router.history.push(pickPostAuthDestination(safeNext));
  };

  const emailDescription = invitation
    ? t("auth.register.invitationLock", {
        workspaceName: invitation.workspace.name,
        roleName: invitation.role.name,
      })
    : fetchingInvitation && showInvitationBanner
      ? t("common.loading")
      : undefined;

  return (
    <AuthCard dataRoute="register" size="wide">
      <Form form={form} onSubmit={onSubmit} className="flex flex-col">
        <RunsheetMark size="md" className="mb-5 hidden sm:inline-flex" />

        <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
          {t("auth.register.title")}
        </h1>
        <p className="mt-2 mb-5 text-sm leading-body text-text-3">
          {t("auth.register.subtitle")}
        </p>

        <FieldGroup className="gap-4">
          {showInvitationBanner && (
            <div
              role="status"
              className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary"
            >
              {t("auth.register.invitationBanner")}
            </div>
          )}

          <AuthInputField
            control={form.control}
            name="fullName"
            id="register-full-name"
            label={t("auth.register.fullNameLabel")}
            icon={<UserIcon aria-hidden="true" />}
            type="text"
            autoComplete="name"
            placeholder={t("auth.register.fullNamePlaceholder")}
          />

          <AuthInputField
            control={form.control}
            name="email"
            id="register-email"
            label={t("auth.register.workEmailLabel")}
            icon={<MailIcon aria-hidden="true" />}
            type="email"
            autoComplete="email"
            placeholder={t("auth.register.workEmailPlaceholder")}
            readOnly={invitation !== null}
            description={emailDescription}
          />

          <AuthInputField
            control={form.control}
            name="password"
            id="register-password"
            label={t("auth.register.passwordLabel")}
            icon={<LockIcon aria-hidden="true" />}
            type="password"
            autoComplete="new-password"
            placeholder={t("auth.register.passwordPlaceholder")}
            description={t("auth.register.passwordHelper")}
          />
        </FieldGroup>

        <p className="mt-1 mb-3.5 text-xs leading-relaxed text-text-3">
          {t("auth.register.termsCopy")}
        </p>

        <Button
          type="submit"
          variant="default"
          size="lg"
          disabled={fetching || form.formState.isSubmitting}
          className="mt-4 w-full font-medium"
        >
          {fetching || form.formState.isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" />
              {t("auth.register.submitting")}
            </>
          ) : (
            t("auth.register.submit")
          )}
        </Button>

        <FormDivider label={t("auth.or")} />
        <GoogleOAuthButton
          intent="sign_in"
          next={safeNext}
          className="w-full"
          label={t("auth.google.signUp")}
        />

        <AuthFooter>
          <p className="text-center text-text-3">
            {t("auth.register.haveAccount")}{" "}
            <Link
              to="/login"
              search={safeNext ? { next: safeNext } : {}}
              className="font-medium text-auth-link hover:text-auth-link-hover"
            >
              {t("auth.register.signIn")}
            </Link>
          </p>
        </AuthFooter>
      </Form>
    </AuthCard>
  );
};

const createRegisterFormSchema = (t: TranslateFn) =>
  z.object({
    fullName: z.string().trim().min(1, t("auth.register.fullNameRequired")),
    email: z.string().trim().email(t("auth.register.invalidEmail")),
    password: z.string().superRefine((value, ctx) => {
      if (newPasswordSchema.safeParse(value).success) return;
      ctx.addIssue({
        code: "custom",
        message: t("auth.register.passwordStrength"),
      });
    }),
  });

const routeApi = getRouteApi("/_auth/register");
