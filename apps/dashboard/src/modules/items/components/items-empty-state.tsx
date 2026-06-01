import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { PackageIcon, PlusIcon, SearchIcon } from "lucide-react";

type ItemsEmptyStateProps = {
  hasItems: boolean;
  canCreate: boolean;
  onCreate: () => void;
};

export const ItemsEmptyState = ({
  hasItems,
  canCreate,
  onCreate,
}: ItemsEmptyStateProps) => {
  const t = useTranslation();
  const action = !hasItems ? (
    <Button type="button" size="sm" disabled={!canCreate} onClick={onCreate}>
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      {t("items.actions.newItem")}
    </Button>
  ) : undefined;

  return (
    <EmptyStateCard
      variant="plain"
      size="compact"
      className="flex-none"
      icon={hasItems ? SearchIcon : PackageIcon}
      title={
        hasItems ? t("items.list.noResultsTitle") : t("items.list.emptyTitle")
      }
      description={
        hasItems
          ? t("items.list.noResultsDescription")
          : t("items.list.emptyDescription")
      }
      actions={action}
    />
  );
};
