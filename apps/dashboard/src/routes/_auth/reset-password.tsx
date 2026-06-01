import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";

type ResetPasswordSearch = { token?: string };

export const Route = createFileRoute("/_auth/reset-password")({
  validateSearch: (search: Record<string, unknown>): ResetPasswordSearch => {
    const token = typeof search.token === "string" ? search.token : undefined;
    return token === undefined ? {} : { token };
  },
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  return <ResetPasswordForm />;
}
