import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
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
import { resolveGuestlistDetailAccess } from "@/modules/guestlists/lib/guestlist-detail-access";
import {
  applyGuestlistErrorsToForm,
  draftFromGuestlist,
  draftToCreateInput,
  draftToUpdateInput,
  emptyGuestlistDraft,
  type GuestlistDraft,
  guestlistDraftResolver,
  mapGuestlistError,
} from "@/modules/guestlists/lib/guestlist-detail-form";
import {
  suggestGuestlistSlug,
  syncGuestlistCodePrefixFromName,
} from "@/modules/guestlists/lib/guestlist-form";

/** Detail pane for guestlist details and custom fields. Composes a header /
 *  tabs / scrollable body / action bar against the form state, filling the
 *  workspace pane it is rendered into. */
export const GuestlistDetailPanel = ({
  mode,
  tab,
  workspaceSlug,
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
  const t = useTranslation();
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [showArchivedFields, setShowArchivedFields] = useState(false);
  const [codePrefixEdited, setCodePrefixEdited] = useState(false);
  const guestlist = mode.kind === "edit" ? mode.guestlist : null;
  const initialDraft = useMemo(
    () =>
      guestlist !== null
        ? draftFromGuestlist(guestlist)
        : emptyGuestlistDraft(),
    [
      guestlist?.id,
      guestlist?.name,
      guestlist?.slug,
      guestlist?.codePrefix,
      guestlist?.description,
      guestlist?.color,
      guestlist?.status,
      guestlist?.updatedAt,
    ],
  );
  const form = useForm<GuestlistDraft>({
    defaultValues: initialDraft,
    resolver: guestlistDraftResolver(t),
    mode: "onSubmit",
  });
  const watchedName = form.watch("name");
  const watchedCodePrefix = form.watch("codePrefix");
  const watchedSlug = form.watch("slug");
  const dirty = form.formState.isDirty;
  const { isArchivedGuestlist, detailsDisabled, canMutateSelectedGuestlist } =
    resolveGuestlistDetailAccess({
      modeKind: mode.kind,
      status: guestlist?.status ?? null,
      formSubmitting: form.formState.isSubmitting,
      eventArchived,
      viewOnly,
      canCreate,
      canUpdate,
      canArchive,
      canRestore,
    });
  const prefixChanged =
    mode.kind === "edit" && watchedCodePrefix !== initialDraft.codePrefix;
  const activeFieldCount =
    guestlist?.customFields.filter((field) => field.status === "ACTIVE")
      .length ?? 0;

  useEffect(() => {
    form.reset(initialDraft);
    setShowSlugEditor(false);
    setShowArchivedFields(false);
    setCodePrefixEdited(false);
  }, [initialDraft, form]);

  useEffect(() => {
    if (mode.kind !== "create") return;
    const current = form.getValues();
    const nextSlug = suggestGuestlistSlug(watchedName);
    const nextCodePrefix = syncGuestlistCodePrefixFromName({
      name: watchedName,
      currentCodePrefix: current.codePrefix,
      codePrefixEdited,
    });
    if (current.slug !== nextSlug) {
      form.setValue("slug", nextSlug, { shouldDirty: true });
    }
    if (current.codePrefix !== nextCodePrefix) {
      form.setValue("codePrefix", nextCodePrefix, { shouldDirty: true });
    }
  }, [watchedName, mode.kind, codePrefixEdited, form]);

  useEffect(() => {
    onDirtyChange(
      mode.kind === "empty" || mode.kind === "not-found" ? false : dirty,
    );
  }, [dirty, mode.kind, onDirtyChange]);

  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const onSubmit = async (values: GuestlistDraft) => {
    try {
      if (mode.kind === "create") {
        await onCreate(draftToCreateInput(values));
      } else if (mode.kind === "edit" && dirty) {
        await onUpdate(mode.guestlist.id, draftToUpdateInput(values));
      }
    } catch (error) {
      applyGuestlistErrorsToForm(form, mapGuestlistError(error, t));
    }
  };

  const reportActionError = () => {
    form.setError("root", {
      type: "server",
      message: t("guestlists.errors.unknown"),
    });
  };
  const archiveSelected = () => {
    if (!guestlist) return;
    void onArchive(guestlist.id).catch(reportActionError);
  };
  const restoreSelected = () => {
    if (!guestlist) return;
    void onRestore(guestlist.id).catch(reportActionError);
  };
  const cancelDetailsEdit = () => {
    if (mode.kind === "create") onCancelCreate();
    form.reset(initialDraft);
  };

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
      form={form}
      onSubmit={onSubmit}
      className="flex min-h-0 flex-1 flex-col"
    >
      <GuestlistDetailHeader
        name={watchedName}
        codePrefix={watchedCodePrefix}
        guestlist={guestlist}
        activeFieldCount={activeFieldCount}
        canArchive={canArchive}
        canRestore={canRestore}
        onArchive={archiveSelected}
        onRestore={restoreSelected}
        onCloseEditor={onCloseEditor}
      />

      <GuestlistDetailAlerts
        showArchived={guestlist !== null && isArchivedGuestlist}
        showEventArchived={eventArchived}
        canRestore={canRestore}
        onRestore={restoreSelected}
      />

      <GuestlistDetailTabs
        activeTab={tab}
        showFieldsTab={guestlist !== null}
        activeFieldCount={activeFieldCount}
        onChangeTab={onChangeTab}
      />

      <WorkspacePaneBody>
        {tab === "details" ? (
          <GuestlistDetailsTabPanel
            form={form}
            watchedCodePrefix={watchedCodePrefix}
            watchedSlug={watchedSlug}
            prefixChanged={prefixChanged}
            detailsDisabled={detailsDisabled}
            showSlugEditor={showSlugEditor}
            onToggleSlugEditor={() => setShowSlugEditor((current) => !current)}
            onCodePrefixEdited={() => setCodePrefixEdited(true)}
          />
        ) : null}

        {tab === "fields" && guestlist ? (
          <GuestlistFieldsTabPanel
            guestlist={guestlist}
            canReadFields={canReadFields}
            canManageFields={canManageFields}
            customFieldsEnabled={customFieldsEnabled}
            eventArchived={eventArchived}
            viewOnly={viewOnly}
            isArchivedGuestlist={isArchivedGuestlist}
            workspaceSlug={workspaceSlug}
            showArchivedFields={showArchivedFields}
            onShowArchivedFieldsChange={setShowArchivedFields}
            onAddField={onAddField}
            onEditField={onEditField}
            onArchiveField={onArchiveField}
            onRestoreField={onRestoreField}
            onReorderFields={onReorderFields}
          />
        ) : null}
      </WorkspacePaneBody>

      {canMutateSelectedGuestlist ? (
        <GuestlistDetailFooter
          modeKind={mode.kind}
          detailsDisabled={detailsDisabled}
          dirty={dirty}
          onCancel={cancelDetailsEdit}
        />
      ) : null}
    </Form>
  );
};
