import { useTranslation } from "@runsheet/i18n";
import { SparklesIcon } from "lucide-react";
import { ButtonLink } from "@/components/routing/button-link";

export const CustomFieldsUpgradeBanner = ({
  workspaceSlug,
}: {
  workspaceSlug: string;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand-soft p-3 text-brand-soft-fg">
      <SparklesIcon className="size-3.5" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-xs">
          {t("guestlists.plan.customFieldsUnavailableTitle")}
        </p>
        <p className="text-or">
          {t("guestlists.plan.customFieldsUnavailableDescription")}
        </p>
      </div>
      <ButtonLink
        to="/$workspaceSlug/settings/billing"
        params={{ workspaceSlug }}
        size="sm"
        variant="outline"
      >
        {t("guestlists.actions.upgrade")}
      </ButtonLink>
    </div>
  );
};
