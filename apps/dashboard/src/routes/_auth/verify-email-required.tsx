import { useTranslation } from "@runsheet/i18n";
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { routes } from "@/lib/routes";
import { pickPostAuthDestination } from "@/lib/safe-next";
import { useLogout } from "@/modules/auth/api/use-logout";
import { useRequestEmailVerification } from "@/modules/auth/api/use-request-email-verification";
import { VerifyEmailRequiredCard } from "@/modules/auth/components/verify-email-required-card";

export const Route = createFileRoute("/_auth/verify-email-required")({
  beforeLoad: ({ context }) => {
    const { appBootstrap } = context;
    if (appBootstrap.status !== "authenticated") {
      throw redirect({ href: routes.login(), replace: true });
    }
    if (appBootstrap.me.emailVerifiedAt != null) {
      throw redirect({ href: pickPostAuthDestination(null), replace: true });
    }
  },
  component: VerifyEmailRequiredRoute,
});

function VerifyEmailRequiredRoute() {
  const t = useTranslation();
  const router = useRouter();
  const context = Route.useRouteContext();
  const email =
    context.appBootstrap.status === "authenticated"
      ? context.appBootstrap.me.email
      : "";
  const { requestEmailVerification, fetching } = useRequestEmailVerification();
  const { logout } = useLogout();

  const onResend = async () => {
    try {
      await requestEmailVerification();
      toast.success(t("auth.verifyRequired.resentToast"));
    } catch (err) {
      toast.error(t(getSafeAppErrorMessageKey(coerceAppError(err))));
    }
  };

  const onSignOut = async () => {
    await logout();
    router.history.push(routes.login());
  };

  return (
    <VerifyEmailRequiredCard
      email={email}
      resending={fetching}
      onResend={() => void onResend()}
      onSignOut={() => void onSignOut()}
    />
  );
}
