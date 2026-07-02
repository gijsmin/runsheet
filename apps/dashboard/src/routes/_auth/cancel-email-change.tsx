import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { coerceAppError } from "@/lib/app-error";
import { readStringParam } from "@/lib/search-param-readers";
import { useCancelEmailChangeByToken } from "@/modules/auth/api/use-cancel-email-change-by-token";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";
import { getVerifyEmailResultState } from "@/modules/auth/lib/verify-email-landing-state";
import {
  getStateIcon,
  getStateTone,
  TokenLandingLoading,
  useTokenLanding,
} from "./-token-landing";

type CancelEmailChangeSearch = { token?: string };

export const Route = createFileRoute("/_auth/cancel-email-change")({
  validateSearch: (
    search: Record<string, unknown>,
  ): CancelEmailChangeSearch => {
    const token = readStringParam(search.token);
    return token === undefined ? {} : { token };
  },
  component: CancelEmailChangeRoute,
});

type ResultKind = "success" | "invalid" | "rateLimited" | "error";

const TITLE_KEYS: Record<ResultKind, TranslationKey> = {
  success: "auth.emailChange.cancelLanding.success.title",
  invalid: "auth.emailChange.cancelLanding.invalid.title",
  rateLimited: "auth.emailChange.cancelLanding.rateLimited.title",
  error: "auth.emailChange.cancelLanding.error.title",
};

const BODY_KEYS: Record<ResultKind, TranslationKey> = {
  success: "auth.emailChange.cancelLanding.success.body",
  invalid: "auth.emailChange.cancelLanding.invalid.body",
  rateLimited: "auth.emailChange.cancelLanding.rateLimited.body",
  error: "auth.emailChange.cancelLanding.error.body",
};

function CancelEmailChangeRoute() {
  const t = useTranslation();
  const search = Route.useSearch();
  const { cancelEmailChangeByToken } = useCancelEmailChangeByToken();

  const run = useCallback(
    (raw: string) =>
      cancelEmailChangeByToken(raw).then(
        (payload) => getVerifyEmailResultState({ payload }),
        (err: unknown) =>
          getVerifyEmailResultState({ error: coerceAppError(err) }),
      ),
    [cancelEmailChangeByToken],
  );
  const { state, retry } = useTokenLanding(search.token, run);

  if (state.kind === "loading") {
    return (
      <TokenLandingLoading
        dataRoute="cancel-email-change"
        message={t("auth.emailChange.cancelLanding.loading")}
      />
    );
  }

  const ctaLabel: TranslationKey =
    state.kind === "success"
      ? "auth.emailChange.cancelLanding.success.cta"
      : state.kind === "error"
        ? "auth.emailChange.cancelLanding.error.retryCta"
        : "auth.emailChange.cancelLanding.invalid.cta";

  const primaryCta =
    state.kind === "error"
      ? { label: t(ctaLabel), onClick: retry }
      : { label: t(ctaLabel), to: "/login" as const };

  return (
    <AuthCard dataRoute="cancel-email-change">
      <StatusFeedbackCard
        icon={getStateIcon(state)}
        tone={getStateTone(state)}
        title={t(TITLE_KEYS[state.kind])}
        body={t(BODY_KEYS[state.kind])}
        primaryCta={primaryCta}
        ctaVariant={state.kind === "success" ? "primary" : "outline"}
        alert={state.kind !== "success"}
      />
    </AuthCard>
  );
}
