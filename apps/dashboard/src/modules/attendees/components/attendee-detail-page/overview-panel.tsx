import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import { AttendeeAssignedItemsSection } from "./attendee-assigned-items-section";
import type {
  AttendeeDetailDatesEditing,
  AttendeeDetailRelatedEditing,
} from "./attendee-detail-actions";
import { AttendeeDetailDatesSection } from "./attendee-detail-dates-section";
import type {
  AttendeeDetailData,
  AttendeeDetailEditing,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";
import { DetailsSection } from "./sections/details-section";
import { LatestHistorySection } from "./sections/latest-history-section";
import { LatestRemarksSection } from "./sections/latest-remarks-section";
import { RelatedSection } from "./sections/related-section";
import { SummarySection } from "./sections/summary-section";

export const AttendeeDetailOverviewPanel = ({
  data,
  expanded,
  onToggleFields,
  onAddRemark,
  onViewAllRemarks,
  onViewAllHistory,
  historyTotal,
  workspaceSlug,
  items,
  eventDateOptions,
  eventDateIds,
  datesEditing,
  relatedEditing,
  editing,
  itemEditing,
}: {
  data: AttendeeDetailData;
  expanded: boolean;
  onToggleFields: () => void;
  onAddRemark: () => void;
  onViewAllRemarks: () => void;
  onViewAllHistory: () => void;
  historyTotal: number;
  /** Workspace slug for the shared activity rows (links; unused while scoped). */
  workspaceSlug: string;
  /** All items the attendee can be assigned — the assigned-items matrix rows. */
  items: readonly AssignableItemOption[];
  /** Event dates as selector options — attending-dates chips + matrix columns. */
  eventDateOptions: readonly EventDateOption[];
  /** The attendee's attended event date ids — matrix columns + dates selection. */
  eventDateIds: readonly string[];
  /** Inline attending-dates editing; absent in Storybook → read-only chips. */
  datesEditing?: AttendeeDetailDatesEditing | undefined;
  relatedEditing?: AttendeeDetailRelatedEditing | undefined;
  editing?: AttendeeDetailEditing | undefined;
  itemEditing?: AttendeeDetailItemEditing | undefined;
}) => (
  <div
    data-component="AttendeeDetailOverviewPanel"
    className="mt-5 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-6 max-xl:grid-cols-1 max-xl:gap-6.5 max-lg:flex max-lg:flex-col max-lg:items-stretch max-lg:gap-5"
  >
    <div className="flex min-w-0 flex-col gap-7 max-lg:contents">
      <DetailsSection
        data={data}
        expanded={expanded}
        onToggle={onToggleFields}
        editing={editing}
        className="max-lg:order-1"
      />
      <AttendeeDetailDatesSection
        dates={eventDateOptions}
        value={eventDateIds}
        editing={datesEditing}
        className="max-lg:order-2"
      />
      <AttendeeAssignedItemsSection
        data={data}
        items={items}
        eventDateOptions={eventDateOptions}
        eventDateIds={eventDateIds}
        itemEditing={itemEditing}
        className="max-lg:order-3"
      />
      <LatestRemarksSection
        data={data}
        onAddRemark={onAddRemark}
        onViewAllRemarks={onViewAllRemarks}
        className="max-lg:order-6"
      />
    </div>
    <div className="sticky top-0 flex min-w-0 flex-col gap-6 max-xl:static max-lg:contents">
      <SummarySection data={data} className="max-lg:order-4" />
      <RelatedSection
        data={data}
        relatedEditing={relatedEditing}
        className="max-lg:order-5"
      />
      <LatestHistorySection
        data={data}
        historyTotal={historyTotal}
        onViewAllHistory={onViewAllHistory}
        workspaceSlug={workspaceSlug}
        className="max-lg:order-7"
      />
    </div>
  </div>
);
