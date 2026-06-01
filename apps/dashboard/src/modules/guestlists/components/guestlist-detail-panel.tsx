import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { ColorPicker } from "@runsheet/ui/components/forms/colorpicker";
import {
  WorkspacePaneBody,
  WorkspacePaneFooter,
} from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  RotateCcwIcon,
  SaveIcon,
  SearchXIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import type {
  CreateGuestlistInput,
  CustomFieldRecord,
  UpdateGuestlistInput,
} from "@/modules/guestlists/api/use-guestlists";
import { CustomFieldsTab } from "@/modules/guestlists/components/custom-fields-tab";
import { GuestlistDetailHeader } from "@/modules/guestlists/components/guestlist-detail-header";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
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
import type { GuestlistEditorTab } from "@/modules/guestlists/lib/guestlist-route-state";

const PREFIX_EXAMPLE_FALLBACK = "GST";

type GuestlistDetailPanelProps = {
  mode: GuestlistDetailMode;
  tab: GuestlistEditorTab;
  workspaceSlug: string;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  canReadFields: boolean;
  canManageFields: boolean;
  customFieldsEnabled: boolean;
  eventArchived: boolean;
  viewOnly: boolean;
  onStartCreate: () => void;
  onCancelCreate: () => void;
  onCloseEditor: () => void;
  onChangeTab: (tab: GuestlistEditorTab) => void;
  onCreate: (input: CreateGuestlistInput) => Promise<void>;
  onUpdate: (guestlistId: string, input: UpdateGuestlistInput) => Promise<void>;
  onArchive: (guestlistId: string) => Promise<void>;
  onRestore: (guestlistId: string) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
  onAddField: () => void;
  onEditField: (field: CustomFieldRecord) => void;
  onArchiveField: (fieldId: string) => void;
  onRestoreField: (fieldId: string) => void;
  onReorderFields: (fieldIds: string[]) => void;
};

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
  const nameId = useId();
  const prefixId = useId();
  const colorId = useId();
  const descriptionId = useId();
  const slugId = useId();
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [showArchivedFields, setShowArchivedFields] = useState(false);
  const [codePrefixEdited, setCodePrefixEdited] = useState(false);
  const guestlist = mode.kind === "edit" ? mode.guestlist : null;
  const initialDraft = useMemo(
    () =>
      guestlist !== null
        ? draftFromGuestlist(guestlist)
        : emptyGuestlistDraft(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  const isArchivedGuestlist = guestlist?.status === "ARCHIVED";
  const detailsDisabled =
    form.formState.isSubmitting ||
    eventArchived ||
    viewOnly ||
    (mode.kind === "create" ? !canCreate : !canUpdate || isArchivedGuestlist);
  const canMutateSelectedGuestlist =
    mode.kind === "create"
      ? canCreate && !eventArchived
      : mode.kind === "edit"
        ? (canUpdate || canArchive || canRestore) && !eventArchived && !viewOnly
        : false;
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

  if (mode.kind === "empty") {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <EmptyStateCard
          variant="panel"
          size="default"
          title={t("guestlists.detail.emptyTitle")}
          description={t("guestlists.detail.emptyDescription")}
          actions={
            <Button
              type="button"
              size="sm"
              disabled={!canCreate}
              onClick={onStartCreate}
            >
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              {t("guestlists.actions.newGuestlist")}
            </Button>
          }
        />
      </div>
    );
  }

  if (mode.kind === "not-found") {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <EmptyStateCard
          variant="panel"
          size="default"
          icon={SearchXIcon}
          title={t("guestlists.detail.notFoundTitle")}
          description={t("guestlists.detail.notFoundDescription")}
          actions={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onCloseEditor}
            >
              <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
              {t("guestlists.actions.backToGuestlists")}
            </Button>
          }
        />
      </div>
    );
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

      {guestlist && isArchivedGuestlist ? (
        <AlertMessage
          tone="warning"
          className="mb-0 shrink-0 rounded-none border-x-0 border-t-0"
          action={
            canRestore ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={restoreSelected}
              >
                <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
                {t("guestlists.actions.restore")}
              </Button>
            ) : null
          }
        >
          <strong>{t("guestlists.detail.archivedTitle")}</strong>{" "}
          {t("guestlists.detail.archivedDescription")}
        </AlertMessage>
      ) : null}

      {eventArchived ? (
        <AlertMessage
          tone="warning"
          className="mb-0 shrink-0 rounded-none border-x-0 border-t-0"
        >
          <strong>{t("guestlists.detail.eventArchivedTitle")}</strong>{" "}
          {t("guestlists.detail.eventArchivedDescription")}
        </AlertMessage>
      ) : null}

      <div className="flex shrink-0 border-border-1 border-b px-4">
        <TabButton
          active={tab === "details"}
          onClick={() => onChangeTab("details")}
        >
          {t("guestlists.detail.detailsTab")}
        </TabButton>
        {guestlist ? (
          <TabButton
            active={tab === "fields"}
            onClick={() => onChangeTab("fields")}
          >
            {t("guestlists.detail.customFieldsTab")}
            <span className="rounded bg-surface-3 px-1.5 text-or text-text-3">
              {activeFieldCount}
            </span>
          </TabButton>
        ) : null}
      </div>

      <WorkspacePaneBody>
        {tab === "details" ? (
          <div className="space-y-5 p-5">
            <Section
              title={t("guestlists.detail.identityTitle")}
              description={t("guestlists.detail.identityDescription")}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_72px] gap-x-3 gap-y-4 md:grid-cols-[minmax(0,1fr)_104px_72px] md:items-start">
                <Controller
                  control={form.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field
                      data-invalid={fieldState.invalid}
                      className="col-span-2 md:col-span-1"
                    >
                      <FieldLabel htmlFor={nameId}>
                        {t("guestlists.fields.name")}
                        <span className="ml-1 text-destructive">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id={nameId}
                        disabled={detailsDisabled}
                        aria-invalid={fieldState.invalid}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />

                <Controller
                  control={form.control}
                  name="codePrefix"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={prefixId}>
                        {t("guestlists.fields.codePrefix")}
                        <span className="ml-1 text-destructive">*</span>
                      </FieldLabel>
                      <Input
                        id={prefixId}
                        value={field.value}
                        disabled={detailsDisabled}
                        aria-invalid={fieldState.invalid}
                        maxLength={3}
                        className="text-center font-mono uppercase tracking-wide"
                        onChange={(event) => {
                          setCodePrefixEdited(true);
                          const next = event.currentTarget.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, "")
                            .slice(0, 3);
                          field.onChange(next);
                        }}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />

                <Controller
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor={colorId}>
                        {t("guestlists.detail.colorLabel")}
                      </FieldLabel>
                      <div className="flex h-9 items-center">
                        <ColorPicker
                          id={colorId}
                          value={field.value}
                          onValueChange={field.onChange}
                          ariaLabel={t("guestlists.detail.colorLabel")}
                          disabled={detailsDisabled}
                          triggerSize="default"
                        />
                      </div>
                    </Field>
                  )}
                />
              </div>

              <div className="text-text-3 text-xs">
                {t("guestlists.detail.prefixHelp", {
                  example: watchedCodePrefix || PREFIX_EXAMPLE_FALLBACK,
                })}
              </div>

              {prefixChanged ? (
                <p className="text-status-yellow-fg text-xs">
                  {t("guestlists.detail.prefixWarning")}
                </p>
              ) : null}

              <Controller
                control={form.control}
                name="description"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={descriptionId}>
                      {t("guestlists.fields.description")}
                    </FieldLabel>
                    <Textarea
                      {...field}
                      id={descriptionId}
                      rows={3}
                      maxLength={2000}
                      disabled={detailsDisabled}
                      placeholder={t(
                        "guestlists.detail.descriptionPlaceholder",
                      )}
                    />
                  </Field>
                )}
              />
            </Section>

            <Section
              title={t("guestlists.detail.urlTitle")}
              description={t("guestlists.detail.urlDescription")}
            >
              <button
                type="button"
                className="inline-flex items-center gap-2 text-text-3 text-xs"
                disabled={detailsDisabled}
                onClick={() => setShowSlugEditor((current) => !current)}
              >
                <ChevronRightIcon
                  className={cn(
                    "size-3.5 transition-transform",
                    showSlugEditor && "rotate-90",
                  )}
                  aria-hidden="true"
                />
                <span className="font-mono text-foreground">
                  {watchedSlug || t("guestlists.detail.slugFallback")}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-primary">
                  {t("guestlists.actions.edit")}
                </span>
              </button>
              {showSlugEditor ? (
                <div className="rounded-xl border border-border bg-surface-2 p-4">
                  <Controller
                    control={form.control}
                    name="slug"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={slugId}>
                          {t("guestlists.fields.slug")}
                        </FieldLabel>
                        <div className="flex flex-col gap-3 sm:flex-row">
                          <Input
                            {...field}
                            id={slugId}
                            disabled={detailsDisabled}
                            className="font-mono"
                            aria-invalid={fieldState.invalid}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={detailsDisabled}
                            onClick={() =>
                              field.onChange(
                                suggestGuestlistSlug(form.getValues("name")),
                              )
                            }
                          >
                            <RotateCcwIcon
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                            {t("guestlists.actions.regenerateFromName")}
                          </Button>
                        </div>
                        <FieldError errors={[fieldState.error]} />
                        <FieldDescription>
                          {t("guestlists.detail.slugHelp")}
                        </FieldDescription>
                      </Field>
                    )}
                  />
                </div>
              ) : null}
            </Section>
          </div>
        ) : null}

        {tab === "fields" && guestlist ? (
          <CustomFieldsTab
            guestlist={guestlist}
            canRead={canReadFields}
            canManage={
              canManageFields &&
              customFieldsEnabled &&
              !eventArchived &&
              !viewOnly &&
              !isArchivedGuestlist
            }
            customFieldsEnabled={customFieldsEnabled}
            workspaceSlug={workspaceSlug}
            showArchived={showArchivedFields}
            onShowArchivedChange={setShowArchivedFields}
            onAddField={onAddField}
            onEditField={onEditField}
            onArchiveField={onArchiveField}
            onRestoreField={onRestoreField}
            onReorderFields={onReorderFields}
          />
        ) : null}
      </WorkspacePaneBody>

      {canMutateSelectedGuestlist ? (
        <WorkspacePaneFooter>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              if (mode.kind === "create") onCancelCreate();
              form.reset(initialDraft);
            }}
          >
            {t("guestlists.actions.cancel")}
          </Button>
          <Button
            type="submit"
            size="sm"
            className="flex-1"
            disabled={detailsDisabled || !dirty}
          >
            <SaveIcon data-icon="inline-start" aria-hidden="true" />
            {mode.kind === "create"
              ? t("guestlists.actions.createGuestlist")
              : t("guestlists.actions.saveChanges")}
          </Button>
        </WorkspacePaneFooter>
      ) : null}
    </Form>
  );
};

const TabButton = ({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={cn(
      "relative inline-flex items-center gap-2 px-3 py-2.5 font-medium text-xs",
      active ? "text-foreground" : "text-text-3 hover:text-foreground",
      active &&
        "after:absolute after:right-2 after:bottom-[-1px] after:left-2 after:h-0.5 after:rounded-full after:bg-foreground",
    )}
    onClick={onClick}
  >
    {children}
  </button>
);

const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <section className="space-y-3">
    <div>
      <h3 className="font-semibold text-foreground text-xs uppercase tracking-wide">
        {title}
      </h3>
      {description ? (
        <p className="mt-1 text-text-3 text-xs">{description}</p>
      ) : null}
    </div>
    {children}
  </section>
);
