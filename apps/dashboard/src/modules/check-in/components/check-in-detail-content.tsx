import { cn } from "@runsheet/ui/lib/utils";
import { useState } from "react";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { CheckInItemsView } from "../lib/check-in-items";
import type { CheckInAttendeeStatus, CheckInDetailState } from "../lib/types";
import { AssignItemDialog } from "./assign-item-dialog";
import { CheckInActionBar } from "./check-in-action-bar";
import { CheckInAlerts } from "./check-in-alerts";
import { CheckInAttendeeHeader } from "./check-in-attendee-header";
import {
  CheckInAttendeeInfo,
  type CheckInInfoField,
} from "./check-in-attendee-info";
import { type CheckInDateCard, CheckInDateCards } from "./check-in-date-cards";
import { CheckInItemsSection } from "./check-in-items-section";
import {
  type CheckInRelatedView,
  CheckInRelatedAttendees,
} from "./check-in-related-attendees";
import {
  type CheckInRemarkView,
  CheckInRemarksSection,
} from "./check-in-remarks-section";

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

export type CheckInDetailPermissions = {
  canIssue: boolean;
  canAddRemark: boolean;
  canAssign: boolean;
  canApproveItems: boolean;
  canPerform: boolean;
  canUndo: boolean;
};

export type CheckInDetailActions = {
  itemsBusy: boolean;
  remarkBusy: boolean;
  assignBusy: boolean;
  actionBusy: boolean;
  onIssue: (recordIds: string[]) => void;
  onUndoIssue: (recordIds: string[]) => void;
  onIssueAll: () => void;
  onAddRemark: (body: string) => Promise<boolean>;
  onAssign: (specs: AssignSpec[]) => Promise<boolean>;
  onOpenDetail: () => void;
  onSelectRelated: (attendeeId: string) => void;
  onCheckIn: () => void;
  onUndoCheckIn: () => void;
  onApproveAndCheckIn: () => void;
};

type Props = {
  data: CheckInDetailData;
  permissions: CheckInDetailPermissions;
  actions: CheckInDetailActions;
};

/**
 * Centered, width-bounded content column. The header border, scroll padding, and
 * footer border stay full-pane (separators bleed edge-to-edge) while the content
 * itself is constrained so the pane never feels stranded on wide screens.
 */
const CONTENT_COLUMN = "mx-auto w-full max-w-2xl";

/**
 * The selected-attendee workspace, shared by the desktop pane and the mobile
 * sheet: a fixed header, a bounded-scroll body (date cards, alerts, items,
 * remarks, related, info), and a sticky action bar footer.
 */
export const CheckInDetailContent = ({ data, permissions, actions }: Props) => {
  const [assignOpen, setAssignOpen] = useState(false);
  const { attendee, detail } = data;

  return (
    <div className="flex h-full flex-col bg-surface-2">
      <div className="shrink-0 border-border-1 border-b px-5 py-3.5">
        <div className={CONTENT_COLUMN}>
          <CheckInAttendeeHeader
            name={attendee.name}
            displayId={attendee.displayId}
            guestlistName={attendee.guestlistName}
            guestlistColor={attendee.guestlistColor}
            status={attendee.status}
            detail={detail}
            timezone={data.timezone}
            counts={data.counts}
            onOpenDetail={actions.onOpenDetail}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className={cn(CONTENT_COLUMN, "flex flex-col gap-4")}>
          {!data.single && data.dateCards.length > 0 && (
            <CheckInDateCards cards={data.dateCards} timezone={data.timezone} />
          )}
          <CheckInAlerts
            blocker={detail.blocker}
            warnings={detail.warnings}
            activeDateLabel={data.activeDateLabel}
          />
          <CheckInItemsSection
            items={data.items}
            single={data.single}
            activeDateLabel={data.activeDateLabel}
            canIssue={permissions.canIssue && detail.canIssueItems}
            canAssign={permissions.canAssign && detail.canIssueItems}
            busy={actions.itemsBusy}
            onIssue={actions.onIssue}
            onUndo={actions.onUndoIssue}
            onIssueAll={actions.onIssueAll}
            onAddExtra={() => setAssignOpen(true)}
          />
          <CheckInAttendeeInfo
            fields={data.info.fields}
            overflowFields={data.info.overflowFields}
            onOpenDetail={actions.onOpenDetail}
          />
          <CheckInRelatedAttendees
            related={data.related}
            single={data.single}
            timezone={data.timezone}
            onSelect={actions.onSelectRelated}
          />
          <CheckInRemarksSection
            remarks={data.remarks}
            canAdd={permissions.canAddRemark}
            busy={actions.remarkBusy}
            onAdd={actions.onAddRemark}
          />
        </div>
      </div>

      <div className="shrink-0 border-border-1 border-t bg-surface-2 px-5 py-3 [padding-bottom:calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className={CONTENT_COLUMN}>
          <CheckInActionBar
            action={detail.action}
            single={data.single}
            activeDateLabel={data.activeDateLabel}
            timezone={data.timezone}
            busy={actions.actionBusy}
            canPerform={permissions.canPerform}
            canUndo={permissions.canUndo}
            onCheckIn={actions.onCheckIn}
            onUndo={actions.onUndoCheckIn}
            onApproveAndCheckIn={actions.onApproveAndCheckIn}
          />
        </div>
      </div>

      <AssignItemDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        eligibleItems={data.eligibleItems}
        activeDateId={data.activeDateId}
        canApproveItems={permissions.canApproveItems}
        busy={actions.assignBusy}
        onAssign={actions.onAssign}
      />
    </div>
  );
};
