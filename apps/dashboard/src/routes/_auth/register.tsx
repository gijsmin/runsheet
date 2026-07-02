import { createFileRoute } from "@tanstack/react-router";
import { readSafeNextParam } from "@/lib/safe-next";
import { RegisterForm } from "@/modules/auth/components/register-form";

type RegisterSearch = { next?: string };

export const Route = createFileRoute("/_auth/register")({
  validateSearch: (search: Record<string, unknown>): RegisterSearch => {
    const next = readSafeNextParam(search);
    return next === undefined ? {} : { next };
  },
  component: RegisterRoute,
});

function RegisterRoute() {
  return <RegisterForm />;
}
