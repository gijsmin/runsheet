import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { InfoIcon, LockIcon } from "lucide-react";

/**
 * Static access-limited state for the partners surface (design
 * `access-limited.png`). Rendered when the viewer lacks `partner.view`; the
 * caller pauses all partner queries so nothing loads. The design's "Request
 * access" button is a deferred product decision (Task 01) — this renders static
 * guidance only, never a `requestAccess` flow. The sidebar nav stays visible.
 */
export const PartnerAccessLimited = () => {
  const t = useTranslation();
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-6 py-16">
      <EmptyStateCard
        variant="plain"
        size="default"
        icon={LockIcon}
        title={t("partners.accessLimited.title")}
        description={
          <span>
            {t("partners.accessLimited.descriptionPrefix")}{" "}
            <code className="rounded bg-surface-3 px-1 py-0.5 font-mono text-text-2 text-xxs">
              {t("partners.accessLimited.permission")}
            </code>{" "}
            {t("partners.accessLimited.descriptionSuffix")}
          </span>
        }
        actions={
          <span className="inline-flex items-center gap-2 rounded-md border border-border-1 bg-surface-2 px-3 py-2 text-text-2 text-xs">
            <InfoIcon
              className="size-3.5 shrink-0 text-text-3"
              aria-hidden="true"
            />
            {t("partners.accessLimited.guidance")}
          </span>
        }
      />
    </div>
  );
};
