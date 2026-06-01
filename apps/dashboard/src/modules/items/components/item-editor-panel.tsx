import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  ArrowLeftIcon,
  PackageXIcon,
  PlusIcon,
  RotateCcwIcon,
} from "lucide-react";
import { Form } from "@/components/form/form";
import type {
  CreateItemInput,
  UpdateItemInput,
} from "@/modules/items/api/use-item-mutations";
import { ItemActionBar } from "@/modules/items/components/item-action-bar";
import { ItemDetailsForm } from "@/modules/items/components/item-details-form";
import { ItemEditorHeader } from "@/modules/items/components/item-editor-header";
import { ItemEditorTabs } from "@/modules/items/components/item-editor-tabs";
import { ItemRulesTab } from "@/modules/items/components/item-rules-tab";
import type { ItemDetailMode, ItemTab } from "@/modules/items/components/types";
import {
  assignmentScopeLabel,
  availabilityLabel,
  headerLimitLabel,
} from "@/modules/items/lib/item-labels";
import { getItemDisplayMetadata } from "@/modules/items/lib/item-settings-model";
import { useItemEditorForm } from "@/modules/items/lib/use-item-editor-form";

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

type ItemEditorPanelProps = {
  mode: ItemDetailMode;
  tab: ItemTab;
  canCreate: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  canRestore: boolean;
  eventArchived: boolean;
  viewOnly: boolean;
  eventDates: ReadonlyArray<EventDateOption>;
  guestlists: ReadonlyArray<GuestlistOption>;
  onStartCreate: () => void;
  onCancelCreate: () => void;
  onCloseEditor: () => void;
  onChangeTab: (tab: ItemTab) => void;
  onCreate: (input: CreateItemInput) => Promise<void>;
  onUpdate: (itemId: string, input: UpdateItemInput) => Promise<void>;
  onArchive: (itemId: string) => Promise<void>;
  onRestore: (itemId: string) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
};

/** Top-level canvas for the item editor. Composes header / tabs / body /
 *  action bar against the form state owned by `useItemEditorForm`. */
export const ItemEditorPanel = ({
  mode,
  tab,
  canCreate,
  canUpdate,
  canArchive,
  canRestore,
  eventArchived,
  viewOnly,
  eventDates,
  guestlists,
  onStartCreate,
  onCancelCreate,
  onCloseEditor,
  onChangeTab,
  onCreate,
  onUpdate,
  onArchive,
  onRestore,
  onDirtyChange,
}: ItemEditorPanelProps) => {
  const t = useTranslation();
  const editor = useItemEditorForm({
    mode,
    onChangeTab,
    onCreate,
    onUpdate,
    onArchive,
    onRestore,
    onCancelCreate,
    onDirtyChange,
  });
  const {
    form,
    watched,
    dirty,
    submitting,
    isEditableMode,
    onSubmit,
    onInvalidSubmit,
    onCancel,
    archiveSelected,
    restoreSelected,
  } = editor;
  const item = mode.kind === "edit" ? mode.item : null;
  const isArchivedItem = item?.status === "ARCHIVED";
  const detailsDisabled =
    submitting ||
    eventArchived ||
    viewOnly ||
    (mode.kind === "create" ? !canCreate : !canUpdate || isArchivedItem);
  const canMutateSelectedItem =
    mode.kind === "create"
      ? canCreate && !eventArchived
      : mode.kind === "edit"
        ? (canUpdate || canArchive || canRestore) && !eventArchived && !viewOnly
        : false;
  const canSubmit =
    isEditableMode &&
    !detailsDisabled &&
    watched.name.trim().length > 0 &&
    (mode.kind === "create" || dirty);

  if (mode.kind === "empty") {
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
  }

  if (mode.kind === "not-found") {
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
  }

  const metadata = item
    ? getItemDisplayMetadata(item)
    : getItemDisplayMetadata({
        id: "new",
        name: watched.name,
        description: watched.description,
        category: watched.category,
        appliesToMode: watched.appliesToMode,
        assignmentScope: watched.assignmentScope,
        quantityLimitMode: watched.quantityLimitMode,
        quantityLimit: watched.quantityLimit,
        color: watched.color,
        icon: watched.icon,
        status: "ACTIVE",
        sortOrder: 0,
        dates: [],
        targetGuestlists: [],
      });

  const summary = [
    assignmentScopeLabel(metadata.assignmentKey, t),
    availabilityLabel(metadata, t),
    headerLimitLabel(metadata.quantityMode, metadata.quantityLimit, t),
  ].join(" · ");

  return (
    <Form
      form={form}
      onSubmit={onSubmit}
      onInvalid={onInvalidSubmit}
      data-editor-component="ItemEditorPanel"
      className="flex min-h-0 flex-1 flex-col"
    >
      <ItemEditorHeader
        item={item}
        draftName={watched.name}
        draftColor={watched.color}
        draftIcon={watched.icon}
        draftCategory={watched.category}
        summary={summary}
        mode={mode}
        canArchive={canArchive}
        canRestore={canRestore}
        onArchive={archiveSelected}
        onRestore={restoreSelected}
        onCloseEditor={onCloseEditor}
      />

      {item && isArchivedItem ? (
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
                {t("items.actions.restore")}
              </Button>
            ) : null
          }
        >
          <strong>{t("items.detail.archivedTitle")}</strong>{" "}
          {t("items.detail.archivedDescription")}
        </AlertMessage>
      ) : null}

      {eventArchived ? (
        <AlertMessage
          tone="warning"
          className="mb-0 shrink-0 rounded-none border-x-0 border-t-0"
        >
          <strong>{t("items.detail.eventArchivedTitle")}</strong>{" "}
          {t("items.detail.eventArchivedDescription")}
        </AlertMessage>
      ) : null}

      <ItemEditorTabs tab={tab} onChangeTab={onChangeTab} />

      {/* Only the tab body scrolls; the header, tabs, and action bar stay
            pinned so the footer is always reachable. */}
      <WorkspacePaneBody>
        {tab === "details" ? (
          <ItemDetailsForm control={form.control} disabled={detailsDisabled} />
        ) : (
          <ItemRulesTab
            form={form}
            eventDates={eventDates}
            guestlists={guestlists}
            disabled={detailsDisabled}
          />
        )}
      </WorkspacePaneBody>

      {canMutateSelectedItem ? (
        <ItemActionBar
          mode={mode}
          isDirty={dirty}
          isSubmitting={submitting}
          canSave={canSubmit}
          onCancel={onCancel}
        />
      ) : null}
    </Form>
  );
};
