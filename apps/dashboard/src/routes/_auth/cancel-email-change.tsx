import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircleIcon,
  CircleSlashIcon,
  ClockIcon,
  RefreshCwIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { coerceAppError } from "@/lib/app-error";
import { readStringParam } from "@/lib/search-param-readers";
import { useCancelEmailChangeByToken } from "@/modules/auth/api/use-cancel-email-change-by-token";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";
import {
  type CancelEmailChangeResultState,
  getCancelEmailChangeInitialState,
  getCancelEmailChangeResultState,
} from "@/modules/auth/lib/cancel-email-change-landing-state";

type CancelEmailChangeSearch = { token?: string };

/** Validates the `?token` search param. */
const validateCancelEmailChangeSearch = (
  search: Record<string, unknown>,
): CancelEmailChangeSearch => {
  const token = readStringParam(search.token);
  return token === undefined ? {} : { token };
};

export const Route = createFileRoute("/_auth/cancel-email-change")({
  validateSearch: validateCancelEmailChangeSearch,
  component: CancelEmailChangeRoute,
});

function CancelEmailChangeRoute() {
  const t = useTranslation();
  const search = Route.useSearch();
  const { cancelEmailChangeByToken } = useCancelEmailChangeByToken();
  const submittedTokenRef = useRef<string | null>(null);
  const [state, setState] = useState<CancelEmailChangeResultState>(() => {
    const initial = getCancelEmailChangeInitialState(search.token);
    return initial.shouldSubmit ? { kind: "loading" } : { kind: "invalid" };
  });

  const submit = useCallback(
    async (raw: string) => {
      setState({ kind: "loading" });
      try {
        const payload = await cancelEmailChangeByToken(raw);
        setState(getCancelEmailChangeResultState({ payload }));
      } catch (err) {
        setState(
          getCancelEmailChangeResultState({ error: coerceAppError(err) }),
        );
      }
    },
    [cancelEmailChangeByToken],
  );

  useEffect(() => {
    const initial = getCancelEmailChangeInitialState(search.token);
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
  }, [search.token, submit]);

  if (state.kind === "loading") {
    return (
      <AuthCard dataRoute="cancel-email-change">
        <div className="flex flex-col items-center py-4 text-center">
          <Spinner className="mb-4 text-muted-foreground" />
          <p className="text-sm font-medium text-text-2">
            {t("auth.emailChange.cancelLanding.loading")}
          </p>
        </div>
      </AuthCard>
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
      ? {
          label: t(ctaLabel),
          onClick: () => {
            const initial = getCancelEmailChangeInitialState(search.token);
            if (initial.shouldSubmit) void submit(initial.token);
          },
        }
      : { label: t(ctaLabel), to: "/login" as const };

  return (
    <AuthCard dataRoute="cancel-email-change">
      <StatusFeedbackCard
        icon={getStateIcon(state)}
        tone={getStateTone(state)}
        title={t(getStateTitleKey(state))}
        body={t(getStateBodyKey(state))}
        primaryCta={primaryCta}
        ctaVariant={state.kind === "success" ? "primary" : "outline"}
        alert={state.kind !== "success"}
      />
    </AuthCard>
  );
}

const getStateIcon = (state: CancelEmailChangeResultState) => {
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
  state: CancelEmailChangeResultState,
): "success" | "info" | "danger" => {
  if (state.kind === "success") return "success";
  if (state.kind === "rateLimited") return "info";
  return "danger";
};

const getStateTitleKey = (
  state: CancelEmailChangeResultState,
): TranslationKey => {
  if (state.kind === "success")
    return "auth.emailChange.cancelLanding.success.title";
  if (state.kind === "rateLimited")
    return "auth.emailChange.cancelLanding.rateLimited.title";
  if (state.kind === "error")
    return "auth.emailChange.cancelLanding.error.title";
  return "auth.emailChange.cancelLanding.invalid.title";
};

const getStateBodyKey = (
  state: CancelEmailChangeResultState,
): TranslationKey => {
  if (state.kind === "success")
    return "auth.emailChange.cancelLanding.success.body";
  if (state.kind === "rateLimited")
    return "auth.emailChange.cancelLanding.rateLimited.body";
  if (state.kind === "error")
    return "auth.emailChange.cancelLanding.error.body";
  return "auth.emailChange.cancelLanding.invalid.body";
};
