import { useTranslation } from "@runsheet/i18n";
import { Form } from "@/components/form/form";
import type {
  CreateItemInput,
  UpdateItemInput,
} from "@/modules/items/api/use-item-mutations";
import { ItemActionBar } from "@/modules/items/components/item-action-bar";
import { ItemEditorHeader } from "@/modules/items/components/item-editor-header";
import { ItemEditorBody } from "@/modules/items/components/item-editor-panel/body";
import {
  ItemEditorEmptyState,
  ItemEditorNotFoundState,
} from "@/modules/items/components/item-editor-panel/empty-states";
import {
  ArchivedItemWarning,
  EventArchivedItemWarning,
} from "@/modules/items/components/item-editor-panel/warnings";
import { ItemEditorTabs } from "@/modules/items/components/item-editor-tabs";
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
      <ItemEditorEmptyState
        canCreate={canCreate}
        onStartCreate={onStartCreate}
      />
    );
  }

  if (mode.kind === "not-found") {
    return <ItemEditorNotFoundState onCloseEditor={onCloseEditor} />;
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
        <ArchivedItemWarning
          canRestore={canRestore}
          onRestore={restoreSelected}
        />
      ) : null}

      {eventArchived ? <EventArchivedItemWarning /> : null}

      <ItemEditorTabs tab={tab} onChangeTab={onChangeTab} />

      <ItemEditorBody
        disabled={detailsDisabled}
        eventDates={eventDates}
        form={form}
        guestlists={guestlists}
        tab={tab}
      />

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
