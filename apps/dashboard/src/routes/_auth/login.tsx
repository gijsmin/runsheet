import { createFileRoute } from "@tanstack/react-router";
import { readSafeNextParam } from "@/lib/safe-next";
import { LoginForm } from "@/modules/auth/components/login-form";

type LoginSearch = { next?: string };

export const Route = createFileRoute("/_auth/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    const next = readSafeNextParam(search);
    return next === undefined ? {} : { next };
  },
  component: LoginRoute,
});

function LoginRoute() {
  return <LoginForm />;
}
