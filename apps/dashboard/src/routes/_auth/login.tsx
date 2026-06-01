import { createFileRoute } from "@tanstack/react-router";
import { safeNextPath } from "@/lib/safe-next";
import { LoginForm } from "@/modules/auth/components/login-form";

type LoginSearch = { next?: string };

export const Route = createFileRoute("/_auth/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    const raw = typeof search.next === "string" ? search.next : undefined;
    const next = safeNextPath(raw) ?? undefined;
    return next === undefined ? {} : { next };
  },
  component: LoginRoute,
});

function LoginRoute() {
  return <LoginForm />;
}
