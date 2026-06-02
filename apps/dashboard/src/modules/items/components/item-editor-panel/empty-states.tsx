import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { ArrowLeftIcon, PackageXIcon, PlusIcon } from "lucide-react";

export const ItemEditorEmptyState = ({
  canCreate,
  onStartCreate,
}: {
  canCreate: boolean;
  onStartCreate: () => void;
}) => {
  const t = useTranslation();
  return (
    <div
      data-editor-component="ItemEditorPanel"
      className="flex min-h-0 flex-1 items-center justify-center p-6"
    >
      <EmptyStateCard
        variant="panel"
        size="default"
        title={t("items.detail.emptyTitle")}
        description={t("items.detail.emptyDescription")}
        actions={
          <Button
            type="button"
            size="sm"
            disabled={!canCreate}
            onClick={onStartCreate}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("items.actions.newItem")}
          </Button>
        }
      />
    </div>
  );
};

export const ItemEditorNotFoundState = ({
  onCloseEditor,
}: {
  onCloseEditor: () => void;
}) => {
  const t = useTranslation();
  return (
    <div
      data-editor-component="ItemEditorPanel"
      className="flex min-h-0 flex-1 items-center justify-center p-6"
    >
      <EmptyStateCard
        variant="panel"
        size="default"
        icon={PackageXIcon}
        title={t("items.detail.notFoundTitle")}
        description={t("items.detail.notFoundDescription")}
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onCloseEditor}
          >
            <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
            {t("items.actions.backToItems")}
          </Button>
        }
      />
    </div>
  );
};
