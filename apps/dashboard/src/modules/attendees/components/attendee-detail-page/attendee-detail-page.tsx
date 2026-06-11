import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { type KeyboardEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  InlineEditTrigger,
  useInlineEdit,
} from "@/modules/attendees/components/inline-editable-field";
import { validateInlineName } from "@/modules/attendees/lib/inline-edit";
import type { AttendeeDetailTab } from "@/modules/attendees/lib/attendee-routes";
import { HeaderEmail } from "@/modules/attendees/components/attendee-detail-header-inline-fields";
import {
  AssignedItemRow,
  AuditTimeline,
  Block,
  BlockHeader,
  Btn,
  NoteAvatar,
  NoteItem,
  PropRow,
  SecLink,
  StatusPill,
  Surface,
} from "./attendee-detail-page-blocks";
import { Icon, type IconName } from "./attendee-detail-page-icons";
import { AttendeeDetailPageSidebar } from "./attendee-detail-page-sidebar";
import type {
  AttendeeDetailData,
  AttendeeDetailEditing,
  DetailField,
  LifecycleTone,
} from "./attendee-detail-view-model";
import { EditableDetailRow } from "./editable-detail-row";

/** Full-page detail tab id (canonical type lives in `attendee-routes`). */
export type TabId = AttendeeDetailTab;

/**
 * Context-bar configuration: the back affordance and the optional "N of M"
 * position indicator. Driven by the route/list state; falls back to the
 * approved sample values so the Storybook stories render the design as-is.
 */
export type AttendeeDetailListContext = {
  backLabel: string;
  onBack?: (() => void) | undefined;
  position?:
    | { index: number; total: number; suffix?: string | undefined }
    | undefined;
  onPrevious?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
};

const DEFAULT_LIST_CONTEXT: AttendeeDetailListContext = {
  backLabel: "Back to Guests",
  position: { index: 2, total: 5, suffix: "matching filters" },
};

const STATUS_DOT: Record<LifecycleTone, string> = {
  pending: "bg-status-yellow",
  approved: "bg-status-green",
  declined: "bg-status-red",
  issued: "bg-foreground",
};

// The Overview "Latest history" previews four specific events; the full
// chronological log (incl. "VIP credential requested") lives in the History tab.
const OVERVIEW_HISTORY_IDS = [
  "h-wristband",
  "h-email",
  "h-parking",
  "h-plus-one",
];

/* ----------------------------------------------------------------- Context bar */

const ContextBar = ({
  listContext,
  onMenu,
}: {
  listContext: AttendeeDetailListContext;
  onMenu?: (() => void) | undefined;
}) => (
  <div className="flex items-center gap-2 border-border-1 border-b bg-muted px-4 py-2 max-[900px]:sticky max-[900px]:top-0 max-[900px]:z-20 max-[900px]:border-border-2 max-[900px]:bg-card max-[900px]:px-3.5 max-[900px]:py-2.25">
    <button
      type="button"
      onClick={onMenu}
      aria-label="Open menu"
      className="hidden size-7.5 place-items-center rounded-md text-text-2 max-[900px]:grid"
    >
      <Icon name="ic-menu" size={16} />
    </button>
    <button
      type="button"
      onClick={listContext.onBack}
      className="inline-flex h-7 items-center gap-2 rounded-full border border-border-2 bg-card pr-3 pl-2.25 font-medium text-foreground text-xxs whitespace-nowrap"
    >
      <Icon name="ic-arrow-left" size={13} className="text-text-3" />
      {listContext.backLabel}
    </button>
    <div className="flex-1" />
    {listContext.position ? (
      <div className="inline-flex items-center gap-1.5">
        <span className="px-1 text-text-3 text-xxs tabular-nums whitespace-nowrap">
          <b className="font-medium text-foreground">
            {listContext.position.index}
          </b>{" "}
          of {listContext.position.total}
          {listContext.position.suffix ? (
            <span className="max-[900px]:hidden">
              {" "}
              {listContext.position.suffix}
            </span>
          ) : null}
        </span>
        <button
          type="button"
          onClick={listContext.onPrevious}
          aria-label="Previous attendee"
          className="grid size-6.5 place-items-center rounded-md border border-border-2 bg-card text-text-2"
        >
          <Icon name="ic-chev" size={14} className="-scale-x-100" />
        </button>
        <button
          type="button"
          onClick={listContext.onNext}
          aria-label="Next attendee"
          className="grid size-6.5 place-items-center rounded-md border border-border-2 bg-card text-text-2"
        >
          <Icon name="ic-chev" size={14} />
        </button>
      </div>
    ) : null}
  </div>
);

/* --------------------------------------------------------------------- Header */

/** Inline-editable H1 name (reuses the shared inline-edit hook + validator). */
const EditableName = ({
  name,
  onSave,
}: {
  name: string;
  onSave: (value: string) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, string>({
    value: name,
    triggerRef,
    toDraft: () => name,
    validate: validateInlineName,
    equals: (next, base) => next.trim() === base.trim(),
    commit: onSave,
  });

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      requestRefocus();
      commitNow(state.draft);
    } else if (event.key === "Escape") {
      event.preventDefault();
      requestRefocus();
      cancel();
    }
  };

  if (state.mode === "edit") {
    return (
      <span className="flex min-w-0 flex-col gap-0.5">
        <Input
          autoFocus
          aria-label={t("attendees.fields.name")}
          aria-invalid={state.errorKey !== null}
          disabled={pending}
          value={state.draft}
          className="-ml-1.5 h-8 w-full max-w-sm border-0 bg-surface-2 px-1.5 font-semibold text-foreground text-xl leading-tight tracking-tight shadow-none"
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={() => commitNow(state.draft)}
          onKeyDown={onKeyDown}
        />
        {state.errorKey ? (
          <span role="alert" className="text-destructive text-xs">
            {t(state.errorKey as TranslationKey)}
          </span>
        ) : null}
      </span>
    );
  }

  // No pencil: the hover fill is the affordance. `-mx-1.5` offsets the padding
  // both sides so the name aligns like the static H1 and the status badge keeps
  // its natural gap (a reserved pencil slot was pushing the badge away).
  return (
    <h1 className="min-w-0">
      <InlineEditTrigger
        ref={triggerRef}
        ariaLabel={t("common.inlineEdit.editField", { field: name })}
        onClick={beginEdit}
        className="-mx-1.5 px-1.5 font-semibold text-foreground text-xl leading-tight tracking-tight hover:bg-hover"
      >
        {name}
      </InlineEditTrigger>
    </h1>
  );
};

/** Approve/Decline — only while the attendee still needs a decision. */
const DecisionButtons = ({
  editing,
  status,
  variant,
}: {
  editing: AttendeeDetailEditing;
  status: LifecycleTone;
  variant: "header" | "mobile";
}) => {
  const t = useTranslation();
  const [pending, setPending] = useState<"approve" | "decline" | null>(null);

  if (status !== "pending") return null;
  if (!editing.canApprove && !editing.canDecline) return null;

  const run = (
    kind: "approve" | "decline",
    action: () => Promise<unknown>,
    successMessage: string,
  ) => {
    setPending(kind);
    void action()
      .then(() => toast.success(successMessage))
      .catch((error) =>
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(error)))),
      )
      .finally(() => setPending(null));
  };

  const fill = variant === "mobile" ? "flex-1" : undefined;
  const busy = pending !== null;

  return (
    <>
      {editing.canApprove ? (
        <Btn
          variant="primary"
          icon="ic-check"
          className={fill}
          disabled={busy}
          onClick={() => run("approve", editing.onApprove, "Attendee approved")}
        >
          Approve
        </Btn>
      ) : null}
      {editing.canDecline ? (
        <Btn
          icon="ic-x"
          className={fill}
          disabled={busy}
          onClick={() => run("decline", editing.onDecline, "Attendee declined")}
        >
          Decline
        </Btn>
      ) : null}
    </>
  );
};

const Header = ({
  attendee,
  editing,
}: {
  attendee: AttendeeDetailData["attendee"];
  editing?: AttendeeDetailEditing | undefined;
}) => {
  const canEdit = editing?.canEditFields ?? false;
  return (
    <header className="flex items-start gap-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && editing ? (
            <EditableName name={attendee.name} onSave={editing.onSaveName} />
          ) : (
            <h1 className="font-semibold text-foreground text-xl leading-tight tracking-tight">
              {attendee.name}
            </h1>
          )}
          <span className="rounded-md border border-border-3 bg-card px-1.75 py-0.5 font-mono text-or text-text-2">
            {attendee.displayId}
          </span>
          <StatusPill tone={attendee.status} label={attendee.statusLabel} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-text-2 text-xs">
            <Icon name="ic-mail" size={14} className="shrink-0 text-text-4" />
            {canEdit && editing ? (
              <HeaderEmail
                email={attendee.email || null}
                canEdit
                onSave={editing.onSaveEmail}
              />
            ) : (
              <span className="whitespace-nowrap">{attendee.email}</span>
            )}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 max-[900px]:hidden">
        {editing ? (
          <DecisionButtons
            editing={editing}
            status={attendee.status}
            variant="header"
          />
        ) : (
          <>
            <Btn variant="primary" icon="ic-check">
              Approve
            </Btn>
            <Btn icon="ic-x">Decline</Btn>
          </>
        )}
        <Btn icon="ic-plus">Assign item</Btn>
        <Btn size="icon" aria-label="More">
          <Icon name="ic-dots" size={15} className="text-text-2" />
        </Btn>
      </div>
    </header>
  );
};

/* ----------------------------------------------------------------------- Tabs */

type TabDescriptor = { id: TabId; label: string; count?: number | undefined };

const Tabs = ({
  tabs,
  active,
  onSelect,
}: {
  tabs: TabDescriptor[];
  active: TabId;
  onSelect: (tab: TabId) => void;
}) => (
  <nav className="mt-4.5 flex items-center gap-0.5 border-border-2 border-b max-[900px]:-mx-4 max-[900px]:px-4">
    {tabs.map((tab) => {
      const isActive = tab.id === active;
      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => onSelect(tab.id)}
          className={cn(
            "relative rounded-t-md px-2.75 py-2 font-medium text-xs whitespace-nowrap max-[900px]:flex-1",
            isActive ? "text-foreground" : "text-text-3",
          )}
        >
          {tab.label}
          {tab.count !== undefined ? (
            <span className="ml-1.5 text-text-4 tabular-nums">{tab.count}</span>
          ) : null}
          {isActive ? (
            <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-t bg-foreground" />
          ) : null}
        </button>
      );
    })}
  </nav>
);

/* --------------------------------------------------------------- Overview parts */

/** A detail row: inline-editable when the field resolves in the editing set. */
const DetailRow = ({
  field,
  editing,
}: {
  field: DetailField;
  editing?: AttendeeDetailEditing | undefined;
}) => {
  const customField =
    editing && field.fieldId
      ? editing.activeFields.find((entry) => entry.id === field.fieldId)
      : undefined;
  if (editing && customField) {
    return (
      <EditableDetailRow
        label={field.key}
        field={customField}
        value={editing.storedById.get(customField.id) ?? null}
        activeFields={editing.activeFields}
        storedById={editing.storedById}
        onCommit={editing.onSaveCustomFields}
        readOnly={!editing.canEditFields}
      />
    );
  }
  return <PropRow field={field} />;
};

const DetailsSection = ({
  data,
  expanded,
  onToggle,
  editing,
  className,
}: {
  data: AttendeeDetailData;
  expanded: boolean;
  onToggle: () => void;
  editing?: AttendeeDetailEditing | undefined;
  className?: string;
}) => (
  <section className={className}>
    <BlockHeader title="Attendee details" />
    <Surface>
      {data.details.map((field) => (
        <DetailRow key={field.key} field={field} editing={editing} />
      ))}
      {expanded
        ? data.detailsOverflow.map((field) => (
            <DetailRow key={field.key} field={field} editing={editing} />
          ))
        : null}
      {data.detailsOverflow.length > 0 ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex w-full items-center gap-2 border-border-1 border-t px-3.5 py-2 font-medium text-brand text-xxs"
        >
          <Icon
            name="ic-chev-down"
            size={13}
            className={cn("text-brand", expanded && "rotate-180")}
          />
          {expanded
            ? "Show fewer fields"
            : `Show ${data.detailsOverflow.length} more fields`}
        </button>
      ) : null}
    </Surface>
  </section>
);

/**
 * Empty-state card: a muted "No X" line with the section's add action on the
 * right (the add button moves here from the header when the section is empty).
 */
const EmptyState = ({
  label,
  actionLabel,
  icon = "ic-plus",
  onAction,
}: {
  label: string;
  actionLabel: string;
  icon?: IconName;
  onAction?: (() => void) | undefined;
}) => (
  <Surface>
    <div className="flex items-center justify-between gap-3 px-3.5 py-3.5">
      <span className="text-text-3 text-xs">{label}</span>
      <Btn size="sm" icon={icon} onClick={onAction}>
        {actionLabel}
      </Btn>
    </div>
  </Surface>
);

const AssignedItemsSection = ({
  data,
  withSummaryLine,
  className,
}: {
  data: AttendeeDetailData;
  withSummaryLine?: boolean;
  className?: string;
}) => {
  const items = data.assignedItems;
  const isEmpty = items.length === 0;
  const approved = items.filter((item) => item.status === "approved").length;
  const issued = items.filter((item) => item.status === "issued").length;
  const pending = items.filter((item) => item.status === "pending").length;
  return (
    <section className={className}>
      <BlockHeader
        title="Assigned items"
        count={items.length || undefined}
        action={
          isEmpty ? undefined : (
            <Btn size="sm" icon="ic-plus">
              Assign item
            </Btn>
          )
        }
      />
      {isEmpty ? (
        <EmptyState label="No assigned items" actionLabel="Assign item" />
      ) : (
        <>
          {withSummaryLine ? (
            <div className="px-0.5 pb-3 text-text-3 text-xxs tabular-nums">
              {items.length} assigned · {approved} approved · {issued} issued ·{" "}
              {pending} pending
            </div>
          ) : null}
          <Surface>
            {items.map((item) => (
              <AssignedItemRow key={item.id} item={item} />
            ))}
          </Surface>
        </>
      )}
    </section>
  );
};

const LatestNoteSection = ({
  data,
  onAddNote,
  className,
}: {
  data: AttendeeDetailData;
  onAddNote: () => void;
  className?: string;
}) => (
  <section className={className}>
    <BlockHeader title="Latest note" />
    {data.notes.length === 0 ? (
      <EmptyState
        label="No notes"
        actionLabel="Add note"
        onAction={onAddNote}
      />
    ) : (
      <Surface>
        <button
          type="button"
          onClick={onAddNote}
          className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left"
        >
          <NoteAvatar initials={data.user.initials} className="size-5.5" />
          <span className="text-text-4 text-xs">Add internal note…</span>
        </button>
        {data.notes[0] ? <NoteItem note={data.notes[0]} /> : null}
        <SecLink>View all notes</SecLink>
      </Surface>
    )}
  </section>
);

const SummarySection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => (
  <section className={className}>
    <BlockHeader title="Record summary" />
    <Surface className="py-1">
      {data.summary.map((row) => (
        <div
          key={row.key}
          className="grid grid-cols-[auto_1fr] items-center gap-2.5 px-3.5 py-1.75 text-xxs [&+&]:border-border-1 [&+&]:border-t"
        >
          <span className="text-text-3">{row.key}</span>
          {row.status ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <span
                className={cn("size-1.75 rounded-full", STATUS_DOT[row.status])}
              />
              {row.value}
            </span>
          ) : (
            <span className="truncate text-right font-medium text-foreground tabular-nums">
              {row.value}
            </span>
          )}
        </div>
      ))}
    </Surface>
  </section>
);

const RelatedSection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => {
  const isEmpty = data.related.length === 0;
  return (
    <section className={className}>
      <BlockHeader
        title="Related attendees"
        count={data.related.length || undefined}
        action={
          isEmpty ? undefined : (
            <Btn size="sm" icon="ic-user-plus">
              Add
            </Btn>
          )
        }
      />
      {isEmpty ? (
        <EmptyState
          label="No related attendees"
          actionLabel="Add"
          icon="ic-user-plus"
        />
      ) : (
        <Surface>
          {data.related.map((related) => (
            <div
              key={related.id}
              className="grid grid-cols-[1fr_14px] items-center gap-2.5 px-3.5 py-2.25 [&+&]:border-border-1 [&+&]:border-t"
            >
              <div className="min-w-0">
                <div className="truncate font-medium text-foreground">
                  {related.name}
                </div>
                <div className="mt-0.5 truncate text-or text-text-3">
                  <span className="text-text-2">{related.relation}</span> ·{" "}
                  {related.meta.join(" · ")}
                </div>
              </div>
              <Icon name="ic-chev" size={13} className="text-text-4" />
            </div>
          ))}
        </Surface>
      )}
    </section>
  );
};

const LatestHistorySection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => (
  <section className={className}>
    <BlockHeader title="Latest history" />
    <Surface>
      <AuditTimeline
        entries={data.history.filter((entry) =>
          OVERVIEW_HISTORY_IDS.includes(entry.id),
        )}
      />
      <SecLink>View full history</SecLink>
    </Surface>
  </section>
);

/* -------------------------------------------------------------------- Panels */

const OverviewPanel = ({
  data,
  expanded,
  onToggleFields,
  onAddNote,
  editing,
}: {
  data: AttendeeDetailData;
  expanded: boolean;
  onToggleFields: () => void;
  onAddNote: () => void;
  editing?: AttendeeDetailEditing | undefined;
}) => (
  <div className="mt-5 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-6 max-[1080px]:grid-cols-1 max-[1080px]:gap-6.5 max-[900px]:flex max-[900px]:flex-col max-[900px]:gap-5">
    <div className="flex min-w-0 flex-col gap-7 max-[900px]:contents">
      <DetailsSection
        data={data}
        expanded={expanded}
        onToggle={onToggleFields}
        editing={editing}
        className="max-[900px]:order-1"
      />
      <AssignedItemsSection data={data} className="max-[900px]:order-2" />
      <LatestNoteSection
        data={data}
        onAddNote={onAddNote}
        className="max-[900px]:order-5"
      />
    </div>
    <div className="sticky top-0 flex min-w-0 flex-col gap-6 max-[1080px]:static max-[900px]:contents">
      <SummarySection data={data} className="max-[900px]:order-3" />
      <RelatedSection data={data} className="max-[900px]:order-4" />
      <LatestHistorySection data={data} className="max-[900px]:order-6" />
    </div>
  </div>
);

const ItemsPanel = ({ data }: { data: AttendeeDetailData }) => (
  <div className="mt-6 max-w-230">
    <AssignedItemsSection data={data} withSummaryLine />
  </div>
);

const NotesPanel = ({ data }: { data: AttendeeDetailData }) => (
  <div className="mt-6 max-w-230">
    {data.notes.length === 0 ? (
      <section>
        <BlockHeader title="Notes" />
        <EmptyState label="No notes" actionLabel="Add note" />
      </section>
    ) : (
      <Block title="Notes" count={data.notes.length}>
        <div className="p-3.5">
          <div className="grid grid-cols-[26px_1fr] items-start gap-2.5">
            <NoteAvatar initials={data.user.initials} className="size-6.5" />
            <div className="min-h-9.5 rounded-lg border border-border-2 bg-muted px-2.5 py-2 text-text-4">
              Add internal note…
            </div>
          </div>
        </div>
        {data.notes[0] ? <NoteItem note={data.notes[0]} /> : null}
      </Block>
    )}
  </div>
);

const HistoryPanel = ({ data }: { data: AttendeeDetailData }) => (
  <div className="mt-6 max-w-230">
    <Block title="History">
      <AuditTimeline entries={data.history} />
    </Block>
  </div>
);

const MobileActions = ({
  editing,
  status,
}: {
  editing?: AttendeeDetailEditing | undefined;
  status: LifecycleTone;
}) => (
  <div
    className="hidden items-center gap-2 border-border-2 border-t bg-card px-3.5 py-2.5 max-[900px]:sticky max-[900px]:bottom-0 max-[900px]:z-30 max-[900px]:flex"
    style={{
      paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))",
    }}
  >
    {editing ? (
      <DecisionButtons editing={editing} status={status} variant="mobile" />
    ) : (
      <>
        <Btn variant="primary" icon="ic-check" className="flex-1">
          Approve
        </Btn>
        <Btn icon="ic-x" className="flex-1">
          Decline
        </Btn>
      </>
    )}
    <Btn size="icon" aria-label="More">
      <Icon name="ic-dots" size={15} className="text-text-2" />
    </Btn>
  </div>
);

/* ---------------------------------------------------------------------- Page */

export type AttendeeDetailPageProps = {
  data: AttendeeDetailData;
  listContext?: AttendeeDetailListContext | undefined;
  /** Controlled active tab. When omitted, the page tracks the tab locally. */
  activeTab?: TabId | undefined;
  /** Initial tab when uncontrolled. */
  defaultTab?: TabId | undefined;
  onTabChange?: ((tab: TabId) => void) | undefined;
  /**
   * Chrome treatment. `standalone` (default) renders the page's static replica
   * sidebar — the approved Storybook/design reference. `embedded` renders the
   * content column only, to sit beside the real event sidebar in the app shell
   * (no duplicate sidebar).
   */
  chrome?: "standalone" | "embedded" | undefined;
  /**
   * Embedded only: open the real mobile sidebar from the context-bar menu
   * button. Ignored in standalone, which toggles the replica sidebar instead.
   */
  onRequestMenu?: (() => void) | undefined;
  /**
   * Editing capability injected by the route container (absent in Storybook →
   * the page is read-only). Enables inline name/email/field edits + the
   * Approve/Decline actions.
   */
  editing?: AttendeeDetailEditing | undefined;
  /**
   * Initial state of the attendee-details "show more/fewer fields" toggle.
   * Defaults to `true` (expanded) so Storybook matches the reference screenshot;
   * the app passes `false` to show sticky fields with the rest behind "Show N
   * more fields".
   */
  defaultFieldsExpanded?: boolean | undefined;
};

/**
 * Presentational attendee-detail page — a pixel-faithful React port of the
 * approved reference (docs/designs/attendees/detail). Pure presentation: it
 * takes a typed view model (`data`) plus context-bar/tab wiring as props. The
 * route container supplies data via an adapter; Storybook supplies the static
 * sample fixture. Tabs are controlled when `activeTab`/`onTabChange` are
 * provided, otherwise tracked locally.
 */
export const AttendeeDetailPage = ({
  data,
  listContext,
  activeTab,
  defaultTab = "overview",
  onTabChange,
  chrome = "standalone",
  onRequestMenu,
  editing,
  defaultFieldsExpanded = true,
}: AttendeeDetailPageProps) => {
  const [internalTab, setInternalTab] = useState<TabId>(defaultTab);
  // Storybook defaults to expanded (matches the reference screenshot); the app
  // passes `false` so the overview shows sticky fields + "Show N more fields".
  const [expanded, setExpanded] = useState(defaultFieldsExpanded);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const tab = activeTab ?? internalTab;
  const selectTab = (next: TabId) => {
    if (onTabChange) onTabChange(next);
    else setInternalTab(next);
  };

  const resolvedListContext = listContext ?? DEFAULT_LIST_CONTEXT;
  // Embedded sits beside the real event sidebar (app shell); standalone renders
  // its own replica sidebar (Storybook/design reference). The menu button opens
  // the real mobile sidebar when embedded, the replica when standalone.
  const isEmbedded = chrome === "embedded";

  const tabs: TabDescriptor[] = [
    { id: "overview", label: "Overview" },
    { id: "items", label: "Items", count: data.assignedItems.length },
    { id: "notes", label: "Notes", count: data.notes.length },
    { id: "history", label: "History" },
  ];

  const content = (
    <main
      className={cn(
        "flex min-h-0 min-w-0 flex-1 flex-col max-[900px]:p-0",
        isEmbedded ? "p-3" : "py-3 pr-3 pl-0",
      )}
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-border-2 bg-muted max-[900px]:overflow-visible max-[900px]:rounded-none max-[900px]:border-0">
        <ContextBar
          listContext={resolvedListContext}
          onMenu={isEmbedded ? onRequestMenu : () => setSidebarOpen(true)}
        />
        <div className="min-h-0 flex-1 bg-muted">
          <div className="mx-auto max-w-280 px-8 pt-6.5 pb-22.5 max-[900px]:max-w-none max-[900px]:px-4 max-[900px]:pt-5 max-[900px]:pb-10">
            <Header attendee={data.attendee} editing={editing} />
            <Tabs tabs={tabs} active={tab} onSelect={selectTab} />
            {tab === "overview" ? (
              <OverviewPanel
                data={data}
                expanded={expanded}
                onToggleFields={() => setExpanded((value) => !value)}
                onAddNote={() => selectTab("notes")}
                editing={editing}
              />
            ) : null}
            {tab === "items" ? <ItemsPanel data={data} /> : null}
            {tab === "notes" ? <NotesPanel data={data} /> : null}
            {tab === "history" ? <HistoryPanel data={data} /> : null}
          </div>
        </div>
      </div>
      <MobileActions editing={editing} status={data.attendee.status} />
    </main>
  );

  // Embedded: the real event sidebar is a sibling rendered by the app shell, so
  // render the content column only (no replica, no duplicate sidebar).
  if (isEmbedded) {
    return (
      <div className="flex min-h-screen w-full min-w-0 flex-col bg-sb-bg text-foreground">
        {content}
      </div>
    );
  }

  // Standalone: render the static replica sidebar so the page matches the
  // approved reference screenshots without depending on app routing.
  return (
    <div className="grid min-h-screen grid-cols-[236px_1fr] bg-sb-bg text-foreground max-[900px]:grid-cols-1">
      <AttendeeDetailPageSidebar open={sidebarOpen} />
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[55] hidden bg-black/30 max-[900px]:block"
        />
      ) : null}
      {content}
    </div>
  );
};
