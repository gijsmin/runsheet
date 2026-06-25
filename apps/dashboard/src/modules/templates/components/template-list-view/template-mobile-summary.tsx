import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";

/**
 * Mobile at-a-glance summary line. Per the no-Draft decision it reports active /
 * (archived, when any) / connected counts — the design's "drafts" segment is
 * intentionally absent.
 */
export const TemplateMobileSummary = ({
  activeCount,
  archivedCount,
  connectedCount,
}: {
  activeCount: number;
  archivedCount: number;
  connectedCount: number;
}) => {
  const t = useTranslation();
  const segments = [
    {
      key: "active",
      dot: "bg-status-green",
      label: t("templates.list.summary.active", { count: activeCount }),
    },
    ...(archivedCount > 0
      ? [
          {
            key: "archived",
            dot: "bg-status-gray",
            label: t("templates.list.summary.archived", {
              count: archivedCount,
            }),
          },
        ]
      : []),
    {
      key: "connected",
      dot: "bg-brand",
      label: t("templates.list.summary.connected", { count: connectedCount }),
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-text-3 text-xs">
      {segments.map((segment) => (
        <span key={segment.key} className="inline-flex items-center gap-1.5">
          <span
            className={cn("size-1.5 rounded-full", segment.dot)}
            aria-hidden="true"
          />
          {segment.label}
        </span>
      ))}
    </div>
  );
};
