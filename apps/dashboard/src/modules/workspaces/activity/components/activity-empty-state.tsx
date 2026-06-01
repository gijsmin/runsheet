import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { ActivityIcon } from "lucide-react";

const ACTIVITY_SKELETON_KEYS = ["a", "b", "c", "d", "e"] as const;

export const ActivityTimelineSkeleton = () => (
  <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
    {ACTIVITY_SKELETON_KEYS.map((key) => (
      <div
        key={key}
        className="grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-3 border-border-1 border-b px-4 py-3 last:border-b-0"
      >
        <Skeleton className="size-3 rounded-sm" />
        <div className="space-y-2">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-2.5 w-2/5" />
        </div>
        <Skeleton className="h-2.5 w-12" />
      </div>
    ))}
  </div>
);

export const ActivityEmptyState = ({
  isFiltered,
  onClear,
}: {
  isFiltered: boolean;
  onClear: () => void;
}) => {
  const t = useTranslation();
  return (
    <EmptyStateCard
      variant="panel"
      size="default"
      className="border-border-1"
      icon={ActivityIcon}
      title={
        isFiltered
          ? t("workspaceActivity.empty.title")
          : t("workspaceActivity.empty.unfilteredTitle")
      }
      actions={
        isFiltered ? (
          <Button type="button" variant="outline" size="sm" onClick={onClear}>
            {t("workspaceActivity.empty.clearFilters")}
          </Button>
        ) : undefined
      }
    />
  );
};
