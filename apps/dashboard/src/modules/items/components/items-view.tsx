import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon } from "lucide-react";
import { UnsavedChangesDialog } from "@/components/dialogs/unsaved-changes-dialog";
import { SettingsWorkspaceTopbar } from "@/components/layout/settings-workspace-topbar";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import { ItemEditorPanel } from "@/modules/items/components/item-editor-panel";
import { ItemsListPanel } from "@/modules/items/components/items-list-panel";
import { ItemsAccessLimited } from "@/modules/items/components/items-view/access-limited";
import type { ItemsViewProps } from "@/modules/items/components/items-view/types";

/** Presentational layer for Settings → Items. Composes the workspace layout:
 *  a main list pane and (when an item is selected or being created) a detail
 *  pane — a sliding desktop `WorkspaceSide`, or the mobile `WorkspaceMain`
 *  itself. Receives all data + callbacks via props. */
export const ItemsView = ({
  canView,
  isArchived,
  viewOnly,
  hasItems,
  canCreate,
  canUpdate,
  canArchive,
  canRestore,
  canReorder,
  allItems,
  filteredItems,
  activeItemId,
  detailMode,
  tab,
  filter,
  search,
  fetching,
  hasError,
  pendingDiscardOpen,
  eventDates,
  guestlists,
  onSearchChange,
  onFilterChange,
  onSelectItem,
  onStartCreate,
  onArchiveItem,
  onRestoreItem,
  onReorderItems,
  onCancelCreate,
  onCloseEditor,
  onChangeTab,
  onCreateItem,
  onUpdateItem,
  onDirtyChange,
  onDiscardOpenChange,
  onCancelDiscard,
  onConfirmDiscard,
}: ItemsViewProps) => {
  const t = useTranslation();
  const detailActive = detailMode.kind !== "empty";

  const mainTopbar = (
    <SettingsWorkspaceTopbar
      title={t("items.title")}
      action={
        hasItems ? (
          <Button
            type="button"
            size="sm"
            disabled={!canCreate}
            onClick={onStartCreate}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("items.actions.newItem")}
          </Button>
        ) : null
      }
    />
  );

  if (!canView) {
    return <ItemsAccessLimited topbar={mainTopbar} />;
  }

  const listPanel = (
    <ItemsListPanel
      items={allItems}
      filteredItems={filteredItems}
      activeItemId={activeItemId}
      search={search}
      filter={filter}
      canCreate={canCreate}
      canArchive={canArchive}
      canRestore={canRestore}
      canReorder={canReorder}
      isArchivedEvent={isArchived}
      viewOnly={viewOnly}
      fetching={fetching}
      hasError={hasError}
      onSearchChange={onSearchChange}
      onFilterChange={onFilterChange}
      onSelect={onSelectItem}
      onCreate={onStartCreate}
      onArchive={onArchiveItem}
      onRestore={onRestoreItem}
      onReorder={onReorderItems}
    />
  );

  const editor = (
    <ItemEditorPanel
      mode={detailMode}
      tab={tab}
      canCreate={canCreate}
      canUpdate={canUpdate}
      canArchive={canArchive}
      canRestore={canRestore}
      eventArchived={isArchived}
      viewOnly={viewOnly}
      eventDates={eventDates}
      guestlists={guestlists}
      onStartCreate={onStartCreate}
      onCancelCreate={onCancelCreate}
      onCloseEditor={onCloseEditor}
      onChangeTab={onChangeTab}
      onCreate={onCreateItem}
      onUpdate={onUpdateItem}
      onArchive={async (itemId) => onArchiveItem(itemId)}
      onRestore={async (itemId) => onRestoreItem(itemId)}
      onDirtyChange={onDirtyChange}
    />
  );

  return (
    <>
      <WorkspaceDetailLayout
        mainPane={
          <>
            {mainTopbar}
            {listPanel}
          </>
        }
        detailPane={editor}
        detailActive={detailActive}
        sideClassName="w-[36rem] xl:w-[42rem]"
      />
      <UnsavedChangesDialog
        open={pendingDiscardOpen}
        onOpenChange={onDiscardOpenChange}
        onCancel={onCancelDiscard}
        onConfirm={onConfirmDiscard}
        title={t("items.dialogs.discardTitle")}
        description={t("items.dialogs.discardDescription")}
        cancelLabel={t("items.actions.keepEditing")}
        confirmLabel={t("items.actions.discardChanges")}
      />
    </>
  );
};
