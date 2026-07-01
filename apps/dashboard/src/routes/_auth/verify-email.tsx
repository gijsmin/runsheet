import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import {
  CheckCircleIcon,
  CircleSlashIcon,
  ClockIcon,
  RefreshCwIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { coerceAppError } from "@/lib/app-error";
import { readStringParam } from "@/lib/search-param-readers";
import { useConfirmEmailChange } from "@/modules/auth/api/use-confirm-email-change";
import { useVerifyEmailLanding } from "@/modules/auth/api/use-verify-email-landing";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";
import {
  getConfirmEmailChangeResultState,
  getVerifyEmailCta,
  getVerifyEmailInitialState,
  getVerifyEmailResultState,
  type VerifyEmailIntent,
  type VerifyEmailResultState,
} from "@/modules/auth/lib/verify-email-landing-state";

export type VerifyEmailSearch = {
  token?: string;
  intent?: "email_change";
};

/**
 * `validateSearch` is exported so it can be unit-tested in isolation — see
 * `-verify-email-search.test.ts`. The route file itself stays React-only.
 */
export const validateVerifyEmailSearch = (
  search: Record<string, unknown>,
): VerifyEmailSearch => {
  const token = readStringParam(search.token);
  const intent = search.intent === "email_change" ? "email_change" : undefined;
  return {
    ...(token !== undefined ? { token } : {}),
    ...(intent !== undefined ? { intent } : {}),
  };
};

export const Route = createFileRoute("/_auth/verify-email")({
  validateSearch: validateVerifyEmailSearch,
  component: VerifyEmailRoute,
});

function VerifyEmailRoute() {
  const search = Route.useSearch();
  if (search.intent === "email_change") {
    return <ConfirmEmailChangeLanding token={search.token} />;
  }
  return <VerifyEmailLanding token={search.token} />;
}

function VerifyEmailLanding({ token }: { token: string | undefined }) {
  const t = useTranslation();
  const router = useRouter();
  const context = Route.useRouteContext();
  const isSignedIn = context.appBootstrap.status === "authenticated";
  const { verifyEmail } = useVerifyEmailLanding();
  const submittedTokenRef = useRef<string | null>(null);
  const [state, setState] = useState<VerifyEmailResultState>(() => {
    const initial = getVerifyEmailInitialState(token, "verify");
    return initial.shouldSubmit ? { kind: "loading" } : { kind: "invalid" };
  });

  const submit = useCallback(
    async (raw: string) => {
      setState({ kind: "loading" });
      try {
        const payload = await verifyEmail(raw);
        setState(getVerifyEmailResultState({ payload }));
      } catch (err) {
        setState(getVerifyEmailResultState({ error: coerceAppError(err) }));
      }
    },
    [verifyEmail],
  );

  useEffect(() => {
    const initial = getVerifyEmailInitialState(token, "verify");
    if (!initial.shouldSubmit) {
      submittedTokenRef.current = null;
      setState({ kind: "invalid" });
      return;
    }
    if (submittedTokenRef.current === initial.token) {
      return;
    }
    submittedTokenRef.current = initial.token;
    void submit(initial.token);
  }, [token, submit]);

  if (state.kind === "loading") {
    return (
      <AuthCard dataRoute="verify-email">
        <div className="flex flex-col items-center py-4 text-center">
          <Spinner className="mb-4 text-muted-foreground" />
          <p className="text-sm font-medium text-text-2">
            {t("auth.verify.loading")}
          </p>
        </div>
      </AuthCard>
    );
  }

  const cta = getVerifyEmailCta(state, isSignedIn, "verify");
  const primaryCta =
    cta.type === "button"
      ? {
          label: t("auth.verify.error.retryCta"),
          onClick: () => {
            const initial = getVerifyEmailInitialState(token, "verify");
            if (initial.shouldSubmit) void submit(initial.token);
          },
        }
      : cta.type === "href"
        ? {
            label: t("auth.verify.invalid.signedInCta"),
            onClick: () => router.history.push(cta.href),
          }
        : {
            label:
              state.kind === "success"
                ? t("auth.verify.success.continueCta")
                : t("auth.verify.invalid.anonymousCta"),
            to: cta.to,
          };

  return (
    <AuthCard dataRoute="verify-email">
      <StatusFeedbackCard
        icon={getStateIcon(state)}
        tone={getStateTone(state)}
        title={t(getStateTitleKey(state, "verify"))}
        body={t(getStateBodyKey(state, "verify"))}
        primaryCta={primaryCta}
        ctaVariant={state.kind === "success" ? "primary" : "outline"}
        alert={state.kind !== "success"}
      />
    </AuthCard>
  );
}

function ConfirmEmailChangeLanding({ token }: { token: string | undefined }) {
  const t = useTranslation();
  const router = useRouter();
  const context = Route.useRouteContext();
  const isSignedIn = context.appBootstrap.status === "authenticated";
  const { confirmEmailChange } = useConfirmEmailChange();
  const submittedTokenRef = useRef<string | null>(null);
  const [state, setState] = useState<VerifyEmailResultState>(() => {
    const initial = getVerifyEmailInitialState(token, "email_change");
    return initial.shouldSubmit ? { kind: "loading" } : { kind: "invalid" };
  });

  const submit = useCallback(
    async (raw: string) => {
      setState({ kind: "loading" });
      try {
        const payload = await confirmEmailChange(raw);
        setState(getConfirmEmailChangeResultState({ payload }));
      } catch (err) {
        setState(
          getConfirmEmailChangeResultState({ error: coerceAppError(err) }),
        );
      }
    },
    [confirmEmailChange],
  );

  useEffect(() => {
    const initial = getVerifyEmailInitialState(token, "email_change");
    if (!initial.shouldSubmit) {
      submittedTokenRef.current = null;
      setState({ kind: "invalid" });
      return;
    }
    if (submittedTokenRef.current === initial.token) {
      return;
    }
    submittedTokenRef.current = initial.token;
    void submit(initial.token);
  }, [token, submit]);

  if (state.kind === "loading") {
    return (
      <AuthCard dataRoute="confirm-email-change">
        <div className="flex flex-col items-center py-4 text-center">
          <Spinner className="mb-4 text-muted-foreground" />
          <p className="text-sm font-medium text-text-2">
            {t("auth.emailChange.landing.loading")}
          </p>
        </div>
      </AuthCard>
    );
  }

  const cta = getVerifyEmailCta(state, isSignedIn, "email_change");
  const primaryCta =
    cta.type === "button"
      ? {
          label: t("auth.emailChange.landing.error.retryCta"),
          onClick: () => {
            const initial = getVerifyEmailInitialState(token, "email_change");
            if (initial.shouldSubmit) void submit(initial.token);
          },
        }
      : cta.type === "href"
        ? {
            label: t("auth.emailChange.landing.invalid.signedInCta"),
            onClick: () => router.history.push(cta.href),
          }
        : {
            label:
              state.kind === "success"
                ? t("auth.emailChange.landing.success.signInCta")
                : t("auth.emailChange.landing.invalid.anonymousCta"),
            to: cta.to,
          };

  return (
    <AuthCard dataRoute="confirm-email-change">
      <StatusFeedbackCard
        icon={getStateIcon(state)}
        tone={getStateTone(state)}
        title={t(getStateTitleKey(state, "email_change"))}
        body={t(getStateBodyKey(state, "email_change"))}
        primaryCta={primaryCta}
        ctaVariant={state.kind === "success" ? "primary" : "outline"}
        alert={state.kind !== "success"}
      />
    </AuthCard>
  );
}

const getStateIcon = (state: VerifyEmailResultState) => {
  switch (state.kind) {
    case "success":
      return <CheckCircleIcon className="size-6" />;
    case "rateLimited":
      return <ClockIcon className="size-6" />;
    case "error":
      return <RefreshCwIcon className="size-6" />;
    default:
      return <CircleSlashIcon className="size-6" />;
  }
};

const getStateTone = (
  state: VerifyEmailResultState,
): "success" | "info" | "danger" => {
  if (state.kind === "success") return "success";
  if (state.kind === "rateLimited") return "info";
  return "danger";
};

const getStateTitleKey = (
  state: VerifyEmailResultState,
  intent: VerifyEmailIntent,
): TranslationKey => {
  if (intent === "email_change") {
    if (state.kind === "success")
      return "auth.emailChange.landing.success.title";
    if (state.kind === "rateLimited")
      return "auth.emailChange.landing.rateLimited.title";
    if (state.kind === "error") return "auth.emailChange.landing.error.title";
    return "auth.emailChange.landing.invalid.title";
  }
  if (state.kind === "success") return "auth.verify.success.title";
  if (state.kind === "rateLimited") return "auth.verify.rateLimited.title";
  if (state.kind === "error") return "auth.verify.error.title";
  return "auth.verify.invalid.title";
};

const getStateBodyKey = (
  state: VerifyEmailResultState,
  intent: VerifyEmailIntent,
): TranslationKey => {
  if (intent === "email_change") {
    if (state.kind === "success")
      return "auth.emailChange.landing.success.body";
    if (state.kind === "rateLimited")
      return "auth.emailChange.landing.rateLimited.body";
    if (state.kind === "error") return "auth.emailChange.landing.error.body";
    return "auth.emailChange.landing.invalid.body";
  }
  if (state.kind === "success") return "auth.verify.success.body";
  if (state.kind === "rateLimited") return "auth.verify.rateLimited.body";
  if (state.kind === "error") return "auth.verify.error.body";
  return "auth.verify.invalid.body";
};
