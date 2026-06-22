import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Form } from "@/components/form/form";
import { GuestlistDetailHeader } from "@/modules/guestlists/components/guestlist-detail-header";
import { GuestlistDetailAlerts } from "@/modules/guestlists/components/guestlist-detail-panel/alerts";
import { GuestlistDetailsTabPanel } from "@/modules/guestlists/components/guestlist-detail-panel/details-tab-panel";
import {
  EmptyDetailState,
  NotFoundDetailState,
} from "@/modules/guestlists/components/guestlist-detail-panel/empty-states";
import { GuestlistFieldsTabPanel } from "@/modules/guestlists/components/guestlist-detail-panel/fields-tab-panel";
import { GuestlistDetailFooter } from "@/modules/guestlists/components/guestlist-detail-panel/footer";
import { GuestlistDetailTabs } from "@/modules/guestlists/components/guestlist-detail-panel/tabs";
import type { GuestlistDetailPanelProps } from "@/modules/guestlists/components/guestlist-detail-panel/types";
import { useGuestlistDetailPanelController } from "@/modules/guestlists/components/guestlist-detail-panel/use-guestlist-detail-panel-controller";

/** Detail pane for guestlist details and custom fields. Composes a header /
 *  tabs / scrollable body / action bar against the form state, filling the
 *  workspace pane it is rendered into. */
export const GuestlistDetailPanel = ({
  mode,
  tab,
  workspaceSlug,
  briefingTemplates = [],
  canCreate,
  canUpdate,
  canArchive,
  canRestore,
  canReadFields,
  canManageFields,
  customFieldsEnabled,
  eventArchived,
  viewOnly,
  onStartCreate,
  onCancelCreate,
  onCloseEditor,
  onChangeTab,
  onCreate,
  onUpdate,
  onArchive,
  onRestore,
  onDirtyChange,
  onAddField,
  onEditField,
  onArchiveField,
  onRestoreField,
  onReorderFields,
}: GuestlistDetailPanelProps) => {
  const controller = useGuestlistDetailPanelController({
    canArchive,
    canCreate,
    canRestore,
    canUpdate,
    eventArchived,
    mode,
    onArchive,
    onCancelCreate,
    onCreate,
    onDirtyChange,
    onRestore,
    onUpdate,
    viewOnly,
  });

  if (mode.kind === "empty") {
    return (
      <EmptyDetailState canCreate={canCreate} onStartCreate={onStartCreate} />
    );
  }

  if (mode.kind === "not-found") {
    return <NotFoundDetailState onCloseEditor={onCloseEditor} />;
  }

  return (
    <Form
      form={controller.form}
      onSubmit={controller.onSubmit}
      className="flex min-h-0 flex-1 flex-col"
    >
      <GuestlistDetailHeader
        name={controller.watchedName}
        codePrefix={controller.watchedCodePrefix}
        guestlist={controller.guestlist}
        activeFieldCount={controller.activeFieldCount}
        canArchive={canArchive}
        canRestore={canRestore}
        onArchive={controller.archiveSelected}
        onRestore={controller.restoreSelected}
        onCloseEditor={onCloseEditor}
      />

      <GuestlistDetailAlerts
        showArchived={
          controller.guestlist !== null && controller.isArchivedGuestlist
        }
        showEventArchived={eventArchived}
        canRestore={canRestore}
        onRestore={controller.restoreSelected}
      />

      <GuestlistDetailTabs
        activeTab={tab}
        showFieldsTab={controller.guestlist !== null}
        activeFieldCount={controller.activeFieldCount}
        onChangeTab={onChangeTab}
      />

      <WorkspacePaneBody>
        {tab === "details" ? (
          <GuestlistDetailsTabPanel
            form={controller.form}
            watchedCodePrefix={controller.watchedCodePrefix}
            watchedSlug={controller.watchedSlug}
            prefixChanged={controller.prefixChanged}
            detailsDisabled={controller.detailsDisabled}
            showSlugEditor={controller.showSlugEditor}
            briefingTemplates={briefingTemplates}
            onToggleSlugEditor={controller.toggleSlugEditor}
            onCodePrefixEdited={controller.onCodePrefixEdited}
          />
        ) : null}

        {tab === "fields" && controller.guestlist ? (
          <GuestlistFieldsTabPanel
            guestlist={controller.guestlist}
            canReadFields={canReadFields}
            canManageFields={canManageFields}
            customFieldsEnabled={customFieldsEnabled}
            eventArchived={eventArchived}
            viewOnly={viewOnly}
            isArchivedGuestlist={controller.isArchivedGuestlist}
            workspaceSlug={workspaceSlug}
            showArchivedFields={controller.showArchivedFields}
            onShowArchivedFieldsChange={controller.setShowArchivedFields}
            onAddField={onAddField}
            onEditField={onEditField}
            onArchiveField={onArchiveField}
            onRestoreField={onRestoreField}
            onReorderFields={onReorderFields}
          />
        ) : null}
      </WorkspacePaneBody>

      {controller.canMutateSelectedGuestlist ? (
        <GuestlistDetailFooter
          modeKind={mode.kind}
          detailsDisabled={controller.detailsDisabled}
          dirty={controller.dirty}
          onCancel={controller.cancelDetailsEdit}
        />
      ) : null}
    </Form>
  );
};
