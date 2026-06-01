import { useTranslation } from "@runsheet/i18n";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import type {
  CreateCustomFieldInput,
  CreateGuestlistInput,
  CustomFieldRecord,
  GuestlistRecord,
  UpdateCustomFieldInput,
  UpdateGuestlistInput,
} from "@/modules/guestlists/api/use-guestlists";
import type { CustomFieldDrawerMode } from "@/modules/guestlists/components/custom-field-drawer";
import { CustomFieldDrawer } from "@/modules/guestlists/components/custom-field-drawer";
import { GuestlistDetailPanel } from "@/modules/guestlists/components/guestlist-detail-panel";
import {
  type GuestlistFilter,
  GuestlistListPanel,
} from "@/modules/guestlists/components/guestlist-list-panel";
import { GuestlistsMainTopbar } from "@/modules/guestlists/components/guestlists-view/guestlists-main-topbar";
import { LimitReachedBanner } from "@/modules/guestlists/components/guestlists-view/limit-reached-banner";
import { UnsavedGuestlistChangesDialog } from "@/modules/guestlists/components/guestlists-view/unsaved-guestlist-changes-dialog";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
import type { GuestlistEditorTab } from "@/modules/guestlists/lib/guestlist-route-state";

type GuestlistsViewProps = {
  workspaceSlug: string;
  eventName: string;
  isArchived: boolean;
  canView: boolean;
  viewOnly: boolean;
  hasGuestlists: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReorder: boolean;
  canReadFields: boolean;
  canManageFields: boolean;
  customFieldsEnabled: boolean;
  guestlists: readonly GuestlistRecord[];
  filteredGuestlists: readonly GuestlistRecord[];
  selectedGuestlist: GuestlistRecord | null;
  activeGuestlistId: string | null;
  detailMode: GuestlistDetailMode;
  tab: GuestlistEditorTab;
  activeCount: number;
  archivedCount: number;
  filter: GuestlistFilter;
  search: string;
  limit: number | null;
  limitReached: boolean;
  fetching: boolean;
  hasError: boolean;
  fieldDrawer: CustomFieldDrawerMode;
  pendingDiscardOpen: boolean;
  onSearchChange: (search: string) => void;
  onFilterChange: (filter: GuestlistFilter) => void;
  onSelectGuestlist: (guestlistId: string) => void;
  onStartCreate: () => void;
  onArchiveGuestlist: (guestlistId: string) => void;
  onRestoreGuestlist: (guestlistId: string) => void;
  onReorderGuestlists: (guestlistIds: string[]) => void;
  onCancelCreate: () => void;
  onCloseEditor: () => void;
  onChangeTab: (tab: GuestlistEditorTab) => void;
  onCreateGuestlist: (input: CreateGuestlistInput) => Promise<void>;
  onUpdateGuestlist: (
    guestlistId: string,
    input: UpdateGuestlistInput,
  ) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
  onOpenFieldCreateDrawer: () => void;
  onOpenFieldEditDrawer: (field: CustomFieldRecord) => void;
  onArchiveField: (fieldId: string) => void;
  onRestoreField: (fieldId: string) => void;
  onReorderFields: (fieldIds: string[]) => void;
  onCreateFieldFromDrawer: (input: CreateCustomFieldInput) => Promise<void>;
  onUpdateFieldFromDrawer: (
    customFieldId: string,
    input: UpdateCustomFieldInput,
  ) => Promise<void>;
  onArchiveFieldFromDrawer: (fieldId: string) => Promise<void>;
  onRestoreFieldFromDrawer: (fieldId: string) => Promise<void>;
  onCloseFieldDrawer: () => void;
  onDiscardOpenChange: (open: boolean) => void;
  onConfirmDiscard: () => void;
  onCancelDiscard: () => void;
};

/** Presentational layer for Settings → Guestlists. Composes the workspace
 *  layout: a main list pane and (when a guestlist is selected or being created)
 *  a detail pane — a sliding desktop `WorkspaceSide`, or the mobile
 *  `WorkspaceMain` itself. Receives all data + callbacks via props. */
export const GuestlistsView = ({
  workspaceSlug,
  eventName,
  isArchived,
  canView,
  viewOnly,
  hasGuestlists,
  canCreate,
  canUpdate,
  canArchive,
  canRestore,
  canReorder,
  canReadFields,
  canManageFields,
  customFieldsEnabled,
  guestlists,
  filteredGuestlists,
  selectedGuestlist,
  activeGuestlistId,
  detailMode,
  tab,
  activeCount,
  archivedCount,
  filter,
  search,
  limit,
  limitReached,
  fetching,
  hasError,
  fieldDrawer,
  pendingDiscardOpen,
  onSearchChange,
  onFilterChange,
  onSelectGuestlist,
  onStartCreate,
  onArchiveGuestlist,
  onRestoreGuestlist,
  onReorderGuestlists,
  onCancelCreate,
  onCloseEditor,
  onChangeTab,
  onCreateGuestlist,
  onUpdateGuestlist,
  onDirtyChange,
  onOpenFieldCreateDrawer,
  onOpenFieldEditDrawer,
  onArchiveField,
  onRestoreField,
  onReorderFields,
  onCreateFieldFromDrawer,
  onUpdateFieldFromDrawer,
  onArchiveFieldFromDrawer,
  onRestoreFieldFromDrawer,
  onCloseFieldDrawer,
  onDiscardOpenChange,
  onConfirmDiscard,
  onCancelDiscard,
}: GuestlistsViewProps) => {
  const t = useTranslation();
  const detailActive = detailMode.kind !== "empty";

  const mainTopbar = (
    <GuestlistsMainTopbar
      activeCount={activeCount}
      canCreate={canCreate}
      hasGuestlists={hasGuestlists}
      limit={limit}
      limitReached={limitReached}
      onStartCreate={onStartCreate}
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
                {t("guestlists.accessLimited.title")}
              </h1>
              <p className="mt-2 text-sm text-text-2">
                {t("guestlists.accessLimited.description")}
              </p>
            </div>
          </WorkspacePaneBody>
        </WorkspaceMain>
      </WorkspaceRoot>
    );
  }

  const listPanel = (
    <GuestlistListPanel
      guestlists={guestlists}
      filteredGuestlists={filteredGuestlists}
      activeGuestlistId={activeGuestlistId}
      search={search}
      filter={filter}
      activeCount={activeCount}
      archivedCount={archivedCount}
      isArchivedEvent={isArchived}
      viewOnly={viewOnly}
      canCreate={canCreate}
      canArchive={canArchive}
      canRestore={canRestore}
      canReorder={canReorder}
      limitReached={limitReached}
      fetching={fetching}
      hasError={hasError}
      onSearchChange={onSearchChange}
      onFilterChange={onFilterChange}
      onSelect={onSelectGuestlist}
      onCreate={onStartCreate}
      onArchive={onArchiveGuestlist}
      onRestore={onRestoreGuestlist}
      onReorder={onReorderGuestlists}
    />
  );

  const listSection = (
    <>
      {mainTopbar}
      {limitReached && limit !== null ? (
        <LimitReachedBanner
          workspaceSlug={workspaceSlug}
          eventName={eventName}
          limit={limit}
        />
      ) : null}
      {listPanel}
    </>
  );

  const editor = (
    <GuestlistDetailPanel
      mode={detailMode}
      tab={tab}
      workspaceSlug={workspaceSlug}
      canCreate={canCreate}
      canUpdate={canUpdate}
      canArchive={canArchive}
      canRestore={canRestore}
      canReadFields={canReadFields}
      canManageFields={canManageFields}
      customFieldsEnabled={customFieldsEnabled}
      eventArchived={isArchived}
      viewOnly={viewOnly}
      onStartCreate={onStartCreate}
      onCancelCreate={onCancelCreate}
      onCloseEditor={onCloseEditor}
      onChangeTab={onChangeTab}
      onCreate={onCreateGuestlist}
      onUpdate={onUpdateGuestlist}
      onArchive={async (guestlistId) => onArchiveGuestlist(guestlistId)}
      onRestore={async (guestlistId) => onRestoreGuestlist(guestlistId)}
      onDirtyChange={onDirtyChange}
      onAddField={onOpenFieldCreateDrawer}
      onEditField={onOpenFieldEditDrawer}
      onArchiveField={onArchiveField}
      onRestoreField={onRestoreField}
      onReorderFields={onReorderFields}
    />
  );

  const fieldDrawerCanManage =
    Boolean(selectedGuestlist) &&
    canManageFields &&
    customFieldsEnabled &&
    !isArchived &&
    selectedGuestlist?.status === "ACTIVE";

  return (
    <>
      <WorkspaceDetailLayout
        mainPane={listSection}
        detailPane={editor}
        detailActive={detailActive}
        sideClassName="w-[36rem] xl:w-[42rem]"
      />

      <UnsavedGuestlistChangesDialog
        open={pendingDiscardOpen}
        onOpenChange={onDiscardOpenChange}
        onCancel={onCancelDiscard}
        onConfirm={onConfirmDiscard}
      />

      <CustomFieldDrawer
        mode={fieldDrawer}
        canManage={fieldDrawerCanManage}
        onClose={onCloseFieldDrawer}
        onCreate={onCreateFieldFromDrawer}
        onUpdate={onUpdateFieldFromDrawer}
        onArchive={onArchiveFieldFromDrawer}
        onRestore={onRestoreFieldFromDrawer}
      />
    </>
  );
};
