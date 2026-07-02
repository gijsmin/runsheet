import { createFileRoute } from "@tanstack/react-router";
import { readStringParam } from "@/lib/search-param-readers";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";

type ResetPasswordSearch = { token?: string };

export const Route = createFileRoute("/_auth/reset-password")({
  validateSearch: (search: Record<string, unknown>): ResetPasswordSearch => {
    const token = readStringParam(search.token);
    return token === undefined ? {} : { token };
  },
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  return <ResetPasswordForm />;
}
