import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import type { BriefingTemplateOption } from "@/modules/guestlists/api/use-briefing-templates-query";
import type {
  CreateCustomFieldInput,
  CreateGuestlistInput,
  CustomFieldRecord,
  GuestlistRecord,
  UpdateCustomFieldInput,
  UpdateGuestlistInput,
} from "@/modules/guestlists/api/use-guestlists";
import type { CustomFieldDrawerMode } from "@/modules/guestlists/components/custom-field-drawer";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";
import { GuestlistsAccessLimited } from "@/modules/guestlists/components/guestlists-view/access-limited";
import { GuestlistsDetailEditor } from "@/modules/guestlists/components/guestlists-view/detail-editor";
import { GuestlistsMainTopbar } from "@/modules/guestlists/components/guestlists-view/guestlists-main-topbar";
import { GuestlistsListSection } from "@/modules/guestlists/components/guestlists-view/list-section";
import { GuestlistsOverlays } from "@/modules/guestlists/components/guestlists-view/overlays";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
import type { GuestlistEditorTab } from "@/modules/guestlists/lib/guestlist-route-state";

export type GuestlistsViewProps = {
  workspaceSlug: string;
  briefingTemplates?: readonly BriefingTemplateOption[];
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
  briefingTemplates = [],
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
    return <GuestlistsAccessLimited topbar={mainTopbar} />;
  }

  const listSection = (
    <GuestlistsListSection
      activeCount={activeCount}
      activeGuestlistId={activeGuestlistId}
      archivedCount={archivedCount}
      canArchive={canArchive}
      canCreate={canCreate}
      canReorder={canReorder}
      canRestore={canRestore}
      eventName={eventName}
      fetching={fetching}
      filter={filter}
      filteredGuestlists={filteredGuestlists}
      guestlists={guestlists}
      hasError={hasError}
      isArchived={isArchived}
      limit={limit}
      limitReached={limitReached}
      search={search}
      topbar={mainTopbar}
      viewOnly={viewOnly}
      workspaceSlug={workspaceSlug}
      onArchiveGuestlist={onArchiveGuestlist}
      onFilterChange={onFilterChange}
      onReorderGuestlists={onReorderGuestlists}
      onRestoreGuestlist={onRestoreGuestlist}
      onSearchChange={onSearchChange}
      onSelectGuestlist={onSelectGuestlist}
      onStartCreate={onStartCreate}
    />
  );

  const editor = (
    <GuestlistsDetailEditor
      canArchive={canArchive}
      canCreate={canCreate}
      canManageFields={canManageFields}
      canReadFields={canReadFields}
      canRestore={canRestore}
      canUpdate={canUpdate}
      customFieldsEnabled={customFieldsEnabled}
      detailMode={detailMode}
      isArchived={isArchived}
      tab={tab}
      viewOnly={viewOnly}
      workspaceSlug={workspaceSlug}
      briefingTemplates={briefingTemplates}
      onArchiveField={onArchiveField}
      onArchiveGuestlist={onArchiveGuestlist}
      onCancelCreate={onCancelCreate}
      onChangeTab={onChangeTab}
      onCloseEditor={onCloseEditor}
      onCreateGuestlist={onCreateGuestlist}
      onDirtyChange={onDirtyChange}
      onOpenFieldCreateDrawer={onOpenFieldCreateDrawer}
      onOpenFieldEditDrawer={onOpenFieldEditDrawer}
      onReorderFields={onReorderFields}
      onRestoreField={onRestoreField}
      onRestoreGuestlist={onRestoreGuestlist}
      onStartCreate={onStartCreate}
      onUpdateGuestlist={onUpdateGuestlist}
    />
  );

  return (
    <>
      <WorkspaceDetailLayout
        mainPane={listSection}
        detailPane={editor}
        detailActive={detailActive}
        sideClassName="w-[36rem] xl:w-[42rem]"
      />

      <GuestlistsOverlays
        canManageFields={canManageFields}
        customFieldsEnabled={customFieldsEnabled}
        fieldDrawer={fieldDrawer}
        isArchived={isArchived}
        pendingDiscardOpen={pendingDiscardOpen}
        selectedGuestlist={selectedGuestlist}
        onArchiveFieldFromDrawer={onArchiveFieldFromDrawer}
        onCancelDiscard={onCancelDiscard}
        onCloseFieldDrawer={onCloseFieldDrawer}
        onConfirmDiscard={onConfirmDiscard}
        onCreateFieldFromDrawer={onCreateFieldFromDrawer}
        onDiscardOpenChange={onDiscardOpenChange}
        onRestoreFieldFromDrawer={onRestoreFieldFromDrawer}
        onUpdateFieldFromDrawer={onUpdateFieldFromDrawer}
      />
    </>
  );
};
