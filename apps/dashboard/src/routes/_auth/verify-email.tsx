import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";
import { coerceAppError } from "@/lib/app-error";
import { readStringParam } from "@/lib/search-param-readers";
import { useConfirmEmailChange } from "@/modules/auth/api/use-confirm-email-change";
import { useVerifyEmailLanding } from "@/modules/auth/api/use-verify-email-landing";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";
import {
  getConfirmEmailChangeResultState,
  getVerifyEmailCta,
  getVerifyEmailResultState,
  type VerifyEmailIntent,
} from "@/modules/auth/lib/verify-email-landing-state";
import {
  getStateIcon,
  getStateTone,
  TokenLandingLoading,
  useTokenLanding,
} from "./-token-landing";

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

type ResultKind = "success" | "invalid" | "rateLimited" | "error";

type LandingKeys = {
  dataRoute: string;
  loading: TranslationKey;
  retryCta: TranslationKey;
  signedInCta: TranslationKey;
  successCta: TranslationKey;
  anonymousCta: TranslationKey;
  title: Record<ResultKind, TranslationKey>;
  body: Record<ResultKind, TranslationKey>;
};

const LANDING_KEYS: Record<VerifyEmailIntent, LandingKeys> = {
  verify: {
    dataRoute: "verify-email",
    loading: "auth.verify.loading",
    retryCta: "auth.verify.error.retryCta",
    signedInCta: "auth.verify.invalid.signedInCta",
    successCta: "auth.verify.success.continueCta",
    anonymousCta: "auth.verify.invalid.anonymousCta",
    title: {
      success: "auth.verify.success.title",
      invalid: "auth.verify.invalid.title",
      rateLimited: "auth.verify.rateLimited.title",
      error: "auth.verify.error.title",
    },
    body: {
      success: "auth.verify.success.body",
      invalid: "auth.verify.invalid.body",
      rateLimited: "auth.verify.rateLimited.body",
      error: "auth.verify.error.body",
    },
  },
  email_change: {
    dataRoute: "confirm-email-change",
    loading: "auth.emailChange.landing.loading",
    retryCta: "auth.emailChange.landing.error.retryCta",
    signedInCta: "auth.emailChange.landing.invalid.signedInCta",
    successCta: "auth.emailChange.landing.success.signInCta",
    anonymousCta: "auth.emailChange.landing.invalid.anonymousCta",
    title: {
      success: "auth.emailChange.landing.success.title",
      invalid: "auth.emailChange.landing.invalid.title",
      rateLimited: "auth.emailChange.landing.rateLimited.title",
      error: "auth.emailChange.landing.error.title",
    },
    body: {
      success: "auth.emailChange.landing.success.body",
      invalid: "auth.emailChange.landing.invalid.body",
      rateLimited: "auth.emailChange.landing.rateLimited.body",
      error: "auth.emailChange.landing.error.body",
    },
  },
};

function VerifyEmailRoute() {
  const search = Route.useSearch();
  return (
    <TokenLanding token={search.token} intent={search.intent ?? "verify"} />
  );
}

function TokenLanding({
  token,
  intent,
}: {
  token: string | undefined;
  intent: VerifyEmailIntent;
}) {
  const t = useTranslation();
  const router = useRouter();
  const context = Route.useRouteContext();
  const isSignedIn = context.appBootstrap.status === "authenticated";
  const { verifyEmail } = useVerifyEmailLanding();
  const { confirmEmailChange } = useConfirmEmailChange();

  const run = useCallback(
    (raw: string) =>
      intent === "email_change"
        ? confirmEmailChange(raw).then(
            (payload) => getConfirmEmailChangeResultState({ payload }),
            (err: unknown) =>
              getConfirmEmailChangeResultState({ error: coerceAppError(err) }),
          )
        : verifyEmail(raw).then(
            (payload) => getVerifyEmailResultState({ payload }),
            (err: unknown) =>
              getVerifyEmailResultState({ error: coerceAppError(err) }),
          ),
    [intent, confirmEmailChange, verifyEmail],
  );
  const { state, retry } = useTokenLanding(token, run);
  const keys = LANDING_KEYS[intent];

  if (state.kind === "loading") {
    return (
      <TokenLandingLoading
        dataRoute={keys.dataRoute}
        message={t(keys.loading)}
      />
    );
  }

  const cta = getVerifyEmailCta(state, isSignedIn, intent);
  const primaryCta =
    cta.type === "button"
      ? { label: t(keys.retryCta), onClick: retry }
      : cta.type === "href"
        ? {
            label: t(keys.signedInCta),
            onClick: () => router.history.push(cta.href),
          }
        : {
            label:
              state.kind === "success"
                ? t(keys.successCta)
                : t(keys.anonymousCta),
            to: cta.to,
          };

  return (
    <AuthCard dataRoute={keys.dataRoute}>
      <StatusFeedbackCard
        icon={getStateIcon(state)}
        tone={getStateTone(state)}
        title={t(keys.title[state.kind])}
        body={t(keys.body[state.kind])}
        primaryCta={primaryCta}
        ctaVariant={state.kind === "success" ? "primary" : "outline"}
        alert={state.kind !== "success"}
      />
    </AuthCard>
  );
}
