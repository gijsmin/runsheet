import { Spinner } from "@runsheet/ui/components/ui/spinner";
import {
  CheckCircleIcon,
  CircleSlashIcon,
  ClockIcon,
  RefreshCwIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AuthCard } from "@/modules/auth/components/auth-card";
import {
  getVerifyEmailInitialState,
  type VerifyEmailResultState,
} from "@/modules/auth/lib/verify-email-landing-state";

/**
 * Shared scaffold for the anonymous email-token landing routes (verify-email,
 * confirm/cancel email change): submits the `?token` once per token value and
 * exposes the result state plus a retry action. `run` must be stable
 * (useCallback) and map its payload/error to a result state without throwing.
 */
export const useTokenLanding = (
  token: string | undefined,
  run: (raw: string) => Promise<VerifyEmailResultState>,
) => {
  const submittedTokenRef = useRef<string | null>(null);
  const [state, setState] = useState<VerifyEmailResultState>(() =>
    getVerifyEmailInitialState(token).shouldSubmit
      ? { kind: "loading" }
      : { kind: "invalid" },
  );

  const submit = useCallback(
    async (raw: string) => {
      setState({ kind: "loading" });
      setState(await run(raw));
    },
    [run],
  );

  useEffect(() => {
    const initial = getVerifyEmailInitialState(token);
    if (!initial.shouldSubmit) {
      submittedTokenRef.current = null;
      setState({ kind: "invalid" });
      return;
    }
    if (submittedTokenRef.current === initial.token) return;
    submittedTokenRef.current = initial.token;
    void submit(initial.token);
  }, [token, submit]);

  const retry = () => {
    const initial = getVerifyEmailInitialState(token);
    if (initial.shouldSubmit) void submit(initial.token);
  };

  return { state, retry };
};

export function TokenLandingLoading({
  dataRoute,
  message,
}: {
  dataRoute: string;
  message: string;
}) {
  return (
    <AuthCard dataRoute={dataRoute}>
      <div className="flex flex-col items-center py-4 text-center">
        <Spinner className="mb-4 text-muted-foreground" />
        <p className="text-sm font-medium text-text-2">{message}</p>
      </div>
    </AuthCard>
  );
}

export const getStateIcon = (state: VerifyEmailResultState) => {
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

export const getStateTone = (
  state: VerifyEmailResultState,
): "success" | "info" | "danger" => {
  if (state.kind === "success") return "success";
  if (state.kind === "rateLimited") return "info";
  return "danger";
};
