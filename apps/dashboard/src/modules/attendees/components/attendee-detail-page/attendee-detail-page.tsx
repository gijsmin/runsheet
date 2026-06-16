import { useTranslation } from "@runsheet/i18n";
import { useState } from "react";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import type { AttendeeDetailTab } from "@/modules/attendees/lib/attendee-routes";
import type {
  AttendeeDetailAssigning,
  AttendeeDetailHistoryPaging,
  AttendeeDetailNotesEditing,
  AttendeeDetailRelatedEditing,
} from "./attendee-detail-actions";
import {
  AttendeeDetailContextBar,
  AttendeeDetailHeader,
  type AttendeeDetailListContext,
  AttendeeDetailMobileActions,
} from "./attendee-detail-header";
import {
  AttendeeDetailHistoryPanel,
  AttendeeDetailItemsPanel,
  AttendeeDetailOverviewPanel,
} from "./attendee-detail-panels";
import {
  type AttendeeDetailTabDescriptor,
  AttendeeDetailTabs,
} from "./attendee-detail-tabs";
import type {
  AttendeeDetailData,
  AttendeeDetailEditing,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";
import { AttendeeRemarksTab } from "./attendee-remarks-tab";

export type { AttendeeDetailListContext };

/** Full-page detail tab id (canonical type lives in `attendee-routes`). */
export type TabId = AttendeeDetailTab;

export type AttendeeDetailPageProps = {
  data: AttendeeDetailData;
  listContext: AttendeeDetailListContext;
  /** Controlled active tab. When omitted, the page tracks the tab locally. */
  activeTab?: TabId | undefined;
  /** Initial tab when uncontrolled. */
  defaultTab?: TabId | undefined;
  onTabChange?: ((tab: TabId) => void) | undefined;
  /** Opens the real mobile sidebar in production, or the story shell sidebar in Storybook. */
  onRequestMenu?: (() => void) | undefined;
  /** Editing capability injected by the route container; absent in Storybook. */
  editing?: AttendeeDetailEditing | undefined;
  /** Grouped assigned-item quick-edit context; absent in Storybook → read-only rows. */
  itemEditing?: AttendeeDetailItemEditing | undefined;
  /** All items the attendee can be assigned — the Items-tab matrix rows. */
  items?: readonly AssignableItemOption[] | undefined;
  /** Event dates as selector options for the Items-tab matrix columns. */
  eventDateOptions?: readonly EventDateOption[] | undefined;
  /** The attendee's attended event date ids — the matrix's active date columns. */
  eventDateIds?: readonly string[] | undefined;
  /** Assign-item dialog affordance (Overview tab quick action); absent in Storybook. */
  assigning?: AttendeeDetailAssigning | undefined;
  /** Related-attendee add/edit/remove context; absent in Storybook → read-only. */
  relatedEditing?: AttendeeDetailRelatedEditing | undefined;
  /** Notes composer context; absent in Storybook → read-only Notes tab. */
  notesEditing?: AttendeeDetailNotesEditing | undefined;
  /** History activity paging; absent in Storybook → no "Load more". */
  historyPaging?: AttendeeDetailHistoryPaging | undefined;
  /**
   * Workspace slug for the shared activity rows (History tab + Overview
   * latest-history). Defaults to "" in Storybook; the rows are scoped to one
   * attendee/event so the actor/event links it would build are unused.
   */
  workspaceSlug?: string | undefined;
  /**
   * Initial state of the attendee-details "show more/fewer fields" toggle.
   * Storybook defaults to expanded; the app passes `false`.
   */
  defaultFieldsExpanded?: boolean | undefined;
};

/**
 * Presentational attendee-detail page. Route containers supply real data via an
 * adapter; Storybook supplies a static fixture and wraps this page in story-only
 * chrome. This component owns only local tab/show-more state and composition.
 */
export const AttendeeDetailPage = ({
  data,
  listContext,
  activeTab,
  defaultTab = "overview",
  onTabChange,
  onRequestMenu,
  editing,
  itemEditing,
  items = [],
  eventDateOptions = [],
  eventDateIds = [],
  assigning,
  relatedEditing,
  notesEditing,
  historyPaging,
  workspaceSlug = "",
  defaultFieldsExpanded = true,
}: AttendeeDetailPageProps) => {
  const t = useTranslation();
  const [internalTab, setInternalTab] = useState<TabId>(defaultTab);
  const [expanded, setExpanded] = useState(defaultFieldsExpanded);

  const tab = activeTab ?? internalTab;
  const selectTab = (next: TabId) => {
    if (onTabChange) onTabChange(next);
    else setInternalTab(next);
  };

  const tabs: AttendeeDetailTabDescriptor[] = [
    { id: "overview", label: t("attendees.detail.tabs.overview") },
    // Distinct item types (parent groups), not unit copies — a tab labelled
    // "Items" reads as item types; the "N items · M units" split lives in-tab.
    {
      id: "items",
      label: t("attendees.detail.tabs.items"),
      count: data.assignedItemsSummary.items,
    },
    // Tab id + URL segment stay "notes" (backward-compat); the UI label is "Remarks".
    {
      id: "notes",
      label: t("attendees.detail.tabs.remarks"),
      count: data.notes.length,
    },
    { id: "history", label: t("attendees.detail.tabs.history") },
  ];

  return (
    <main
      data-component="AttendeeDetailPage"
      className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden overscroll-none bg-sb-bg p-3 text-foreground max-lg:p-0"
    >
      <div
        data-component="AttendeeDetailPanel"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden overscroll-none rounded-xl border border-border-2 bg-muted max-lg:rounded-none max-lg:border-0"
      >
        <div className="shrink-0">
          <AttendeeDetailContextBar
            listContext={listContext}
            onMenu={onRequestMenu}
          />
        </div>
        <div
          data-component="AttendeeDetailScrollBody"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted"
        >
          <div
            data-component="AttendeeDetailContent"
            className="mx-auto max-w-280 px-8 pt-6.5 pb-10 max-lg:max-w-none max-lg:px-4 max-lg:pt-5"
          >
            <AttendeeDetailHeader attendee={data.attendee} editing={editing} />
            <AttendeeDetailTabs tabs={tabs} active={tab} onSelect={selectTab} />
            {tab === "overview" ? (
              <AttendeeDetailOverviewPanel
                data={data}
                expanded={expanded}
                onToggleFields={() => setExpanded((value) => !value)}
                onAddNote={() => selectTab("notes")}
                onViewAllItems={() => selectTab("items")}
                onViewAllNotes={() => selectTab("notes")}
                onViewAllHistory={() => selectTab("history")}
                historyTotal={historyPaging?.total ?? data.history.length}
                workspaceSlug={workspaceSlug}
                assigning={assigning}
                relatedEditing={relatedEditing}
                editing={editing}
                itemEditing={itemEditing}
              />
            ) : null}
            {tab === "items" ? (
              <AttendeeDetailItemsPanel
                data={data}
                items={items}
                eventDateOptions={eventDateOptions}
                eventDateIds={eventDateIds}
                itemEditing={itemEditing}
              />
            ) : null}
            {tab === "notes" ? (
              <AttendeeRemarksTab data={data} notesEditing={notesEditing} />
            ) : null}
            {tab === "history" ? (
              <AttendeeDetailHistoryPanel
                data={data}
                historyPaging={historyPaging}
                workspaceSlug={workspaceSlug}
              />
            ) : null}
          </div>
        </div>
      </div>
      <AttendeeDetailMobileActions
        editing={editing}
        status={data.attendee.status}
      />
    </main>
  );
};
