import { useTranslation } from "@runsheet/i18n";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { TriangleAlertIcon } from "lucide-react";
import { safeNextPath } from "@/lib/safe-next";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";

type OAuthErrorSearch = { next?: string };

export const Route = createFileRoute("/_auth/oauth-error")({
  validateSearch: (search: Record<string, unknown>): OAuthErrorSearch => {
    const raw = typeof search.next === "string" ? search.next : undefined;
    const next = safeNextPath(raw) ?? undefined;
    return next === undefined ? {} : { next };
  },
  component: OAuthErrorRoute,
});

function OAuthErrorRoute() {
  const t = useTranslation();
  const router = useRouter();
  const search = Route.useSearch();
  const primaryCta = search.next
    ? {
        label: t("auth.google.error.cta"),
        onClick: () => router.history.push(search.next ?? "/login"),
      }
    : {
        label: t("auth.google.error.cta"),
        to: "/login" as const,
      };

  return (
    <AuthCard dataRoute="oauth-error">
      <StatusFeedbackCard
        alert
        icon={<TriangleAlertIcon className="size-6" />}
        tone="danger"
        title={t("auth.google.error.title")}
        body={t("auth.google.error.body")}
        primaryCta={primaryCta}
      />
    </AuthCard>
  );
}
