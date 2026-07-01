import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type { CheckInInfoField } from "../components/check-in-attendee-info";
import type { CheckInDateCard } from "../components/check-in-date-cards";
import type { CheckInRelatedView } from "../components/check-in-related-attendees";
import type { CheckInRemarkView } from "../components/check-in-remarks-section";
import { authorName, formatFieldValue } from "./check-in-detail-format";
import { eventDateLabel } from "./check-in-format";
import { buildCheckInItems, type CheckInItemsView } from "./check-in-items";
import { deriveCheckInState } from "./check-in-status";
import type {
  CheckInAttendeeStatus,
  CheckInDetailState,
  CheckInRowView,
} from "./types";

export type CheckInDetailData = {
  attendee: {
    id: string;
    name: string;
    displayId: string;
    guestlistName: string;
    guestlistColor: string | null;
    status: CheckInAttendeeStatus;
  };
  detail: CheckInDetailState;
  single: boolean;
  activeDateId: string | null;
  activeDateLabel: string;
  timezone: string;
  dateCards: CheckInDateCard[];
  items: CheckInItemsView;
  remarks: CheckInRemarkView[];
  related: CheckInRelatedView[];
  info: { fields: CheckInInfoField[]; overflowFields: CheckInInfoField[] };
  counts: {
    issued: number;
    assigned: number;
    remarkCount: number;
    relatedCount: number;
  };
  eligibleItems: readonly AssignableItemOption[];
};

export type CheckInDetailActions = {
  itemsBusy: boolean;
  remarkBusy: boolean;
  assignBusy: boolean;
  actionBusy: boolean;
  onApproveAndIssue: (ids: {
    approveIds: string[];
    issueIds: string[];
  }) => void;
  onUndoIssue: (recordIds: string[]) => void;
  onAddRemark: (body: string) => Promise<boolean>;
  onAssign: (specs: AssignSpec[]) => Promise<boolean>;
  onOpenDetail: () => void;
  /** Select the related attendee in-page by their display id (`CRW-123`). */
  onSelectRelated: (displayId: string) => void;
  onCheckIn: () => void;
  onUndoCheckIn: () => void;
  onApproveAndCheckIn: () => void;
};

type EventDate = {
  id: string;
  name: string | null;
  startsAt: string;
  isShowDay: boolean;
};

type BuildCheckInDetailDataInput = {
  record: AttendeeDetailRecord;
  event: {
    dates: readonly EventDate[];
    timezone: string;
  };
  single: boolean;
  activeDateId: string | null;
  activeDateLabel: string;
  rowsById: ReadonlyMap<string, CheckInRowView>;
  permissions: { canApprove: boolean; canIssueItems: boolean };
  eligibleItems: readonly AssignableItemOption[];
  labels: {
    email: string;
    guestlist: string;
    dates: string;
    checkboxYes: string;
  };
};

/** Builds selected-attendee check-in detail data from the loaded attendee record. */
export const buildCheckInDetailData = ({
  record,
  event,
  single,
  activeDateId,
  activeDateLabel,
  rowsById,
  permissions,
  eligibleItems,
  labels,
}: BuildCheckInDetailDataInput): CheckInDetailData => {
  const attending = single
    ? true
    : record.eventDates.some((date) => date.id === activeDateId);
  const items = buildCheckInItems(record.assignedItems ?? [], {
    activeDateId,
    single,
  });
  const activeDateCheckIn =
    (record.checkIns ?? []).find(
      (checkIn) => (checkIn.eventDate?.id ?? null) === activeDateId,
    ) ?? null;
  const detailState = deriveCheckInState({
    status: record.status,
    checkedIn: activeDateCheckIn !== null,
    checkedInAt: activeDateCheckIn?.checkedInAt ?? null,
    attendingActiveDate: attending,
    single,
    issuableCount: items.issuableTotal,
    permissions,
  });
  const issued = items.rows.reduce((sum, row) => sum + row.issued, 0);
  const assigned = items.rows.reduce((sum, row) => sum + row.assigned, 0);

  return {
    attendee: {
      id: record.id,
      name: record.name,
      displayId: record.displayId,
      guestlistName: record.guestlist.name,
      guestlistColor: record.guestlist.color,
      status: record.status,
    },
    detail: detailState,
    single,
    activeDateId,
    activeDateLabel,
    timezone: event.timezone,
    dateCards: single ? [] : buildDateCards(record, event, activeDateId),
    items,
    remarks: (record.remarks ?? []).map((remark) => ({
      id: remark.id,
      author: authorName(remark.createdBy),
      role: remark.createdByTitle ?? null,
      time: eventDateLabel(
        { name: null, startsAt: remark.createdAt },
        event.timezone,
      ),
      body: remark.body,
    })),
    related: (record.relatedAttendees ?? []).map((link) => {
      const row = rowsById.get(link.attendee.id);
      return {
        id: link.attendee.id,
        name: link.attendee.name,
        guestlistName: link.attendee.guestlist.name,
        displayId: link.attendee.displayId,
        checkedIn: row?.checkedIn ?? false,
        checkedInAt: row?.checkedInAt ?? null,
        attendingActiveDate: row?.attendingActiveDate ?? true,
      };
    }),
    info: {
      fields: [
        { label: labels.email, value: record.email ?? "" },
        { label: labels.guestlist, value: record.guestlist.name },
        ...(single
          ? []
          : [
              {
                label: labels.dates,
                value: record.eventDates
                  .map((date) => eventDateLabel(date, event.timezone))
                  .join(", "),
              },
            ]),
      ],
      overflowFields: (record.customFieldValues ?? []).map((field) => ({
        label: field.customField.label,
        value: formatFieldValue(field.value, labels.checkboxYes),
      })),
    },
    counts: {
      issued,
      assigned,
      remarkCount: (record.remarks ?? []).length,
      relatedCount: (record.relatedAttendees ?? []).length,
    },
    eligibleItems,
  };
};

const buildDateCards = (
  record: AttendeeDetailRecord,
  event: { dates: readonly EventDate[]; timezone: string },
  activeDateId: string | null,
): CheckInDateCard[] =>
  event.dates.map((date) => ({
    id: date.id,
    label: eventDateLabel(date, event.timezone),
    attending: record.eventDates.some((d) => d.id === date.id),
    checkedInAt:
      (record.checkIns ?? []).find(
        (checkIn) => checkIn.eventDate?.id === date.id,
      )?.checkedInAt ?? null,
    isActive: date.id === activeDateId,
  }));
