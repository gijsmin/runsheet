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
import { Progress } from "@runsheet/ui/components/ui/progress";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon, SparklesIcon } from "lucide-react";
import { SettingsWorkspaceTopbar } from "@/components/layout/settings-workspace-topbar";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import { ButtonLink } from "@/components/routing/button-link";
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
    <SettingsWorkspaceTopbar
      title={t("guestlists.title")}
      action={
        limit !== null || hasGuestlists ? (
          <div className="flex items-center gap-2">
            {limit !== null ? (
              <UsagePill
                current={activeCount}
                limit={limit}
                full={limitReached}
                className="hidden sm:flex"
              />
            ) : null}
            {hasGuestlists ? (
              <Button
                type="button"
                size="sm"
                disabled={!canCreate}
                onClick={onStartCreate}
              >
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                {t("guestlists.actions.newGuestlist")}
              </Button>
            ) : null}
          </div>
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

const UsagePill = ({
  current,
  limit,
  full,
  className,
}: {
  current: number;
  limit: number;
  full: boolean;
  className?: string;
}) => {
  const t = useTranslation();
  return (
    <div
      className={cn(
        "flex h-9 items-center gap-3 rounded-lg border bg-surface px-3 text-sm",
        full
          ? "border-status-yellow/30 bg-status-yellow-soft text-status-yellow-fg"
          : "border-border text-text-2",
        className,
      )}
    >
      <Progress
        value={Math.min(100, (current / Math.max(limit, 1)) * 100)}
        className="h-1.5 w-14"
      />
      <span className="font-medium">
        {t("guestlists.plan.usage", { current, limit })}
      </span>
    </div>
  );
};

const LimitReachedBanner = ({
  workspaceSlug,
  eventName,
  limit,
}: {
  workspaceSlug: string;
  eventName: string;
  limit: number;
}) => {
  const t = useTranslation();
  return (
    <div className="mx-2 mt-2 flex items-center gap-4 rounded-xl border border-brand/20 bg-brand-soft p-4 text-brand-soft-fg md:mx-3 md:mt-3">
      <div className="grid size-10 place-items-center rounded-lg bg-background/60">
        <SparklesIcon className="size-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground">
          {t("guestlists.plan.limitTitle")}
        </p>
        <p className="text-sm">
          {t("guestlists.plan.limitDescription", { eventName, limit })}
        </p>
      </div>
      <ButtonLink
        to="/$workspaceSlug/settings/billing"
        params={{ workspaceSlug }}
        variant="outline"
      >
        {t("guestlists.actions.upgradePlan")}
      </ButtonLink>
    </div>
  );
};

const UnsavedGuestlistChangesDialog = ({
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
            {t("guestlists.dialogs.discardTitle")}
          </DialogTitle>
          <DialogDescription className="text-text-2 text-xs leading-5">
            {t("guestlists.dialogs.discardDescription")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 border-border-1 border-t pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("guestlists.actions.keepEditing")}
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            {t("guestlists.actions.discardChanges")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const filterGuestlists = (
  guestlists: readonly GuestlistRecord[],
  filter: GuestlistFilter,
  search: string,
): GuestlistRecord[] => {
  const normalized = search.trim().toLocaleLowerCase();
  return guestlists.filter((guestlist) => {
    const statusMatches =
      filter === "all" ||
      guestlist.status === (filter === "active" ? "ACTIVE" : "ARCHIVED");
    const searchMatches =
      normalized.length === 0 ||
      guestlist.name.toLocaleLowerCase().includes(normalized) ||
      guestlist.codePrefix.toLocaleLowerCase().includes(normalized);
    return statusMatches && searchMatches;
  });
};
