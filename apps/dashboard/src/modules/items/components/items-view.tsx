import { useTranslation } from "@runsheet/i18n";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { PlusIcon } from "lucide-react";
import { SettingsWorkspaceTopbar } from "@/components/layout/settings-workspace-topbar";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import type {
  CreateItemInput,
  ItemRecord,
  UpdateItemInput,
} from "@/modules/items/api/use-item-mutations";
import { ItemEditorPanel } from "@/modules/items/components/item-editor-panel";
import { ItemsListPanel } from "@/modules/items/components/items-list-panel";
import type {
  ItemDetailMode,
  ItemFilter,
  ItemTab,
} from "@/modules/items/components/types";

type EventDateOption = {
  id: string;
  startsAt?: string | null;
  endsAt?: string | null;
  name?: string | null;
};

type GuestlistOption = {
  id: string;
  name: string;
  color?: string | null;
  activeCount?: number | null;
};

type ItemsViewProps = {
  canView: boolean;
  isArchived: boolean;
  viewOnly: boolean;
  hasItems: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  allItems: readonly ItemRecord[];
  filteredItems: readonly ItemRecord[];
  activeItemId: string | null;
  detailMode: ItemDetailMode;
  tab: ItemTab;
  filter: ItemFilter;
  search: string;
  fetching: boolean;
  hasError: boolean;
  pendingDiscardOpen: boolean;
  eventDates: ReadonlyArray<EventDateOption>;
  guestlists: ReadonlyArray<GuestlistOption>;
  onSearchChange: (search: string) => void;
  onFilterChange: (filter: ItemFilter) => void;
  onSelectItem: (itemId: string) => void;
  onStartCreate: () => void;
  onArchiveItem: (itemId: string) => void;
  onRestoreItem: (itemId: string) => void;
  onReorderItems: (itemIds: string[]) => void;
  onCancelCreate: () => void;
  onCloseEditor: () => void;
  onChangeTab: (tab: ItemTab) => void;
  onCreateItem: (input: CreateItemInput) => Promise<void>;
  onUpdateItem: (itemId: string, input: UpdateItemInput) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
  onDiscardOpenChange: (open: boolean) => void;
  onCancelDiscard: () => void;
  onConfirmDiscard: () => void;
};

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
    return (
      <WorkspaceRoot>
        <WorkspaceMain pane="main" className="flex-1">
          {mainTopbar}
          <WorkspacePaneBody className="grid place-items-center p-8">
            <div className="max-w-md text-center">
              <h1 className="font-semibold text-foreground text-xl">
                {t("items.accessLimited.title")}
              </h1>
              <p className="mt-2 text-sm text-text-2">
                {t("items.accessLimited.description")}
              </p>
            </div>
          </WorkspacePaneBody>
        </WorkspaceMain>
      </WorkspaceRoot>
    );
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
      <UnsavedItemChangesDialog
        open={pendingDiscardOpen}
        onOpenChange={onDiscardOpenChange}
        onCancel={onCancelDiscard}
        onConfirm={onConfirmDiscard}
      />
    </>
  );
};

const UnsavedItemChangesDialog = ({
  open,
  onOpenChange,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  const t = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="gap-5 p-5 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="font-semibold text-sm leading-5">
            {t("items.dialogs.discardTitle")}
          </DialogTitle>
          <DialogDescription className="text-text-2 text-xs leading-5">
            {t("items.dialogs.discardDescription")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 border-border-1 border-t pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("items.actions.keepEditing")}
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            {t("items.actions.discardChanges")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
