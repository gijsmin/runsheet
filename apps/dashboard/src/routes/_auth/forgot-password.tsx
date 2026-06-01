import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordForm } from "@/modules/auth/components/forgot-password-form";

export const Route = createFileRoute("/_auth/forgot-password")({
  component: ForgotPasswordRoute,
});

function ForgotPasswordRoute() {
  return <ForgotPasswordForm />;
}
