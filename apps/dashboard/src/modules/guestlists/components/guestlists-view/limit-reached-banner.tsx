import { useTranslation } from "@runsheet/i18n";
import { SparklesIcon } from "lucide-react";
import { ButtonLink } from "@/components/routing/button-link";

export const LimitReachedBanner = ({
  workspaceSlug,
  eventName,
  limit,
}: {
  workspaceSlug: string;
  eventName: string;
  limit: number;
}) => {
  const t = useTranslation();
  return (
    <div className="mx-2 mt-2 flex items-center gap-4 rounded-xl border border-brand/20 bg-brand-soft p-4 text-brand-soft-fg md:mx-3 md:mt-3">
      <div className="grid size-10 place-items-center rounded-lg bg-background/60">
        <SparklesIcon className="size-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground">
          {t("guestlists.plan.limitTitle")}
        </p>
        <p className="text-sm">
          {t("guestlists.plan.limitDescription", { eventName, limit })}
        </p>
      </div>
      <ButtonLink
        to="/$workspaceSlug/settings/billing"
        params={{ workspaceSlug }}
        variant="outline"
      >
        {t("guestlists.actions.upgradePlan")}
      </ButtonLink>
    </div>
  );
};
