import { createFileRoute } from "@tanstack/react-router";
import { safeNextPath } from "@/lib/safe-next";
import { RegisterForm } from "@/modules/auth/components/register-form";

type RegisterSearch = { next?: string };

export const Route = createFileRoute("/_auth/register")({
  validateSearch: (search: Record<string, unknown>): RegisterSearch => {
    const raw = typeof search.next === "string" ? search.next : undefined;
    const next = safeNextPath(raw) ?? undefined;
    return next === undefined ? {} : { next };
  },
  component: RegisterRoute,
});

function RegisterRoute() {
  return <RegisterForm />;
}
