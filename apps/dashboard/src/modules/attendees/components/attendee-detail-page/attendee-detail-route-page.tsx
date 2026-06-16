import { useTranslation } from "@runsheet/i18n";
import { useSidebar } from "@runsheet/ui/components/ui/sidebar";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useAttendeeAssignItemAction } from "@/modules/attendees/api/use-attendee-assign-item-action";
import { useAttendeeDatesAction } from "@/modules/attendees/api/use-attendee-dates-action";
import { useAttendeeDetailItemActions } from "@/modules/attendees/api/use-attendee-detail-item-actions";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { useAttendeeNoteAction } from "@/modules/attendees/api/use-attendee-note-action";
import { useAttendeeRelatedActions } from "@/modules/attendees/api/use-attendee-related-actions";
import { AssignItemDialog } from "@/modules/attendees/components/assigned-items/assign-item-dialog";
import { AddRelatedDialog } from "@/modules/attendees/components/attendee-related-section/add-related-dialog";
import {
  toAssignableItemOption,
  toEventDateOptions,
} from "@/modules/attendees/lib/assigned-items-display";
import type { AttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import {
  ALL_GUESTLISTS_SLUG,
  ATTENDEES_DETAIL_TO,
  ATTENDEES_LIST_TO,
  type AttendeeDetailTab,
  getAttendeeDetailTabSegment,
} from "@/modules/attendees/lib/attendee-routes";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";
import type {
  AttendeeDetailDatesEditing,
  AttendeeDetailHistoryPaging,
  AttendeeDetailNotesEditing,
  AttendeeDetailRelatedEditing,
} from "./attendee-detail-actions";
import {
  type AttendeeDetailListContext,
  AttendeeDetailPage,
} from "./attendee-detail-page";
import {
  AttendeeDetailMessage,
  AttendeeDetailSkeleton,
} from "./attendee-detail-states";
import type {
  AttendeeDetailEditing,
  AttendeeDetailItemEditing,
  RelatedAttendee,
} from "./attendee-detail-view-model";
import { EditRelationDialog } from "./edit-relation-dialog";
import { useAttendeeDetailPageModel } from "./use-attendee-detail-page-model";

const toTitle = (slug: string) => slug.charAt(0).toUpperCase() + slug.slice(1);

/** Stable empty fallback so the assign hook's memo isn't invalidated each render. */
const EMPTY_EVENT_DATE_IDS: readonly string[] = [];

export type AttendeeDetailRoutePageProps = {
  workspaceSlug: string;
  eventSlug: string;
  /** Rendered display id of the open attendee (e.g. "CRW-12"). */
  attendeeId: string;
  /** Guestlist scope slug the detail was opened from ("all" or a slug). */
  guestlistSlug: string;
  /** Active detail tab parsed from the optional `{-$tab}` segment. */
  tab: AttendeeDetailTab;
  /** List filters carried back to the list and across tab changes. */
  search: AttendeeListSearch;
};

/**
 * Route container for the full-page attendee detail. Resolves the real record
 * via `useAttendeeDetailPageModel` (display id → UUID → detail), drives the
 * route-addressable tabs, and wires "Back to <list>" navigation carrying the
 * list filters. Renders inside the normal event shell (`workspace` surface) so
 * the real event sidebar stays visible. The prev/next position indicator is
 * omitted until preserved list state exists. History renders the attendee
 * activity feed through the shared activity display components.
 */
export const AttendeeDetailRoutePage = ({
  workspaceSlug,
  eventSlug,
  attendeeId,
  guestlistSlug,
  tab,
  search,
}: AttendeeDetailRoutePageProps) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { setOpenMobile } = useSidebar();
  const { event } = useActiveEvent();
  const mutations = useAttendeeMutations(event.id);
  const model = useAttendeeDetailPageModel({ attendeeId });
  // Item quick-edit runner (hooks must be unconditional; the real attendee UUID
  // + approve flag arrive once `model.edit` resolves, before any row is shown).
  const itemActions = useAttendeeDetailItemActions({
    attendeeId: model.edit?.attendeeId ?? "",
    canApprove: model.edit?.canApproveItems ?? false,
    refetch: model.refetch,
  });

  // Per-item valid event dates power the expanded editor's Add date(s) options.
  // The event item catalog already carries each item's targeting (`appliesToMode`
  // + `dates`); only loaded when the viewer can assign items.
  const [itemsResult] = useEventItemsQuery({
    workspaceSlug,
    eventSlug,
    eventId: event.id,
    pause: !(model.edit?.canAssignItems ?? false),
  });
  const itemDateOptionsByItemId = useMemo(
    () =>
      new Map(
        (itemsResult.data?.eventBySlug?.items ?? []).map((item) => [
          item.id,
          toAssignableItemOption(item, event.timezone).dates,
        ]),
      ),
    [itemsResult.data?.eventBySlug?.items, event.timezone],
  );
  // Event dates as Items-tab matrix columns; the matrix filters these to the
  // attendee's attended ids (the builder drops unselected dates).
  const eventDateOptions = useMemo(
    () => toEventDateOptions(event.dates, event.timezone),
    [event.dates, event.timezone],
  );

  // Detail-surface actions (assign item, related add/edit/remove, create note).
  // Hooks stay unconditional; the real attendee UUID + permission flags arrive
  // once `model.edit` resolves. A combined refetch refreshes record + activity.
  const assignAction = useAttendeeAssignItemAction({
    attendeeId: model.edit?.attendeeId ?? "",
    guestlistId: model.edit?.guestlistId ?? "",
    attendeeEventDateIds: model.edit?.eventDateIds ?? EMPTY_EVENT_DATE_IDS,
    canAssign: model.edit?.canAssignItems ?? false,
    refetch: model.refetch,
  });
  const relatedActions = useAttendeeRelatedActions({
    attendeeId: model.edit?.attendeeId ?? "",
    canManage: model.edit?.canManageRelated ?? false,
    refetch: model.refetch,
  });
  const noteAction = useAttendeeNoteAction({
    attendeeId: model.edit?.attendeeId ?? "",
    refetch: model.refetch,
  });
  const datesAction = useAttendeeDatesAction({
    attendeeId: model.edit?.attendeeId ?? "",
    refetch: model.refetch,
  });
  const [assignOpen, setAssignOpen] = useState(false);
  const [relatedAddOpen, setRelatedAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<RelatedAttendee | null>(null);

  const listContext = useMemo<AttendeeDetailListContext>(
    () => ({
      backLabel:
        guestlistSlug === ALL_GUESTLISTS_SLUG
          ? t("attendees.detail.page.backToAttendees")
          : t("attendees.detail.page.backToList", {
              name: toTitle(guestlistSlug),
            }),
      onBack: () => {
        void navigate({
          to: ATTENDEES_LIST_TO,
          params: { workspaceSlug, eventSlug, guestlistSlug },
          search,
        });
      },
    }),
    [t, navigate, workspaceSlug, eventSlug, guestlistSlug, search],
  );

  if (model.accessDenied) {
    return (
      <AttendeeDetailMessage
        title={t("attendees.detail.page.accessDeniedTitle")}
        description={t("attendees.detail.page.accessDeniedDescription")}
        backLabel={listContext.backLabel}
        onBack={listContext.onBack}
      />
    );
  }
  if (model.loading) {
    return <AttendeeDetailSkeleton />;
  }
  const data = model.data;
  if (!data || model.notFound || model.error) {
    return (
      <AttendeeDetailMessage
        title={
          model.error
            ? t("attendees.detail.errorTitle")
            : t("attendees.detail.notFoundTitle")
        }
        description={
          model.error
            ? t("attendees.detail.page.errorDescription")
            : t("attendees.detail.notFoundDescription")
        }
        backLabel={listContext.backLabel}
        onBack={listContext.onBack}
      />
    );
  }

  const edit = model.edit;
  const editing: AttendeeDetailEditing | undefined = edit
    ? {
        canEditFields: edit.canEditFields,
        activeFields: edit.activeFields,
        storedById: edit.storedById,
        onSaveName: (value) =>
          mutations.updateAttendee(edit.attendeeId, { name: value }),
        onSaveEmail: (value) =>
          mutations.updateAttendee(edit.attendeeId, { email: value }),
        onSaveCustomFields: (entries) =>
          mutations.setAttendeeCustomFieldValues(edit.attendeeId, {
            values: entries,
          }),
        canApprove: edit.canApprove,
        canDecline: edit.canDecline,
        onApprove: () => mutations.approveAttendee(edit.attendeeId),
        onDecline: () => mutations.declineAttendee(edit.attendeeId),
      }
    : undefined;
  // Grouped-row quick edits run through the item-actions hook, gated per row by
  // the viewer's `item.assign` / `item.approve` permissions + copy eligibility.
  const itemEditing: AttendeeDetailItemEditing | undefined = edit
    ? {
        canManage: edit.canAssignItems,
        canApprove: edit.canApproveItems,
        busyGroupKey: itemActions.busyGroupKey,
        itemDateOptionsByItemId,
        onSaveAllocations: itemActions.saveAllocations,
        onRemoveGroup: itemActions.removeGroup,
        onApprove: itemActions.approveGroup,
        onDecline: itemActions.declineGroup,
        onRevoke: itemActions.revokeGroup,
        onApproveRecords: itemActions.approveRecords,
        onDeclineRecords: itemActions.declineRecords,
        onRevokeRecords: itemActions.revokeRecords,
        onSetApprovedQuantity: itemActions.setApprovedQuantity,
        onAssignItem: () => setAssignOpen(true),
      }
    : undefined;

  const relatedIds = new Set(data.related.map((related) => related.attendeeId));
  // Inline attending-dates editing: replaces the attendee's event dates via
  // `updateAttendee`. Gated by `attendee.update` (same flag as name/email edit);
  // the runner toasts the conflict + refetches so a rejected change reverts.
  const datesEditing: AttendeeDetailDatesEditing | undefined = edit
    ? {
        canEdit: edit.canEditFields,
        saving: datesAction.saving,
        onSave: (eventDateIds) => {
          void datesAction.save(eventDateIds);
        },
      }
    : undefined;
  const relatedEditing: AttendeeDetailRelatedEditing | undefined = edit
    ? {
        canManage: edit.canManageRelated,
        busyId: relatedActions.busyId,
        onAdd: () => setRelatedAddOpen(true),
        onEdit: (related) => setEditTarget(related),
        onRemove: (related) => {
          void relatedActions.removeRelated(related.id, related.attendeeId);
        },
      }
    : undefined;
  const notesEditing: AttendeeDetailNotesEditing | undefined = edit
    ? {
        // Create + edit + delete share the `attendee.remarks.manage` permission.
        canCreate: edit.canManageRemarks,
        canManage: edit.canManageRemarks,
        busy: noteAction.busy,
        onCreate: noteAction.createNote,
        onUpdate: noteAction.updateNote,
        onDelete: noteAction.deleteNote,
      }
    : undefined;
  const historyPaging: AttendeeDetailHistoryPaging = {
    total: model.history.total,
    hasNextPage: model.history.hasNextPage,
    loadingMore: model.history.loadingMore,
    onLoadMore: model.history.loadMore,
  };

  return (
    <>
      <AttendeeDetailPage
        data={data}
        workspaceSlug={workspaceSlug}
        listContext={listContext}
        activeTab={tab}
        onTabChange={(next) => {
          void navigate({
            to: ATTENDEES_DETAIL_TO,
            params: {
              workspaceSlug,
              eventSlug,
              guestlistSlug,
              attendeeId,
              tab: getAttendeeDetailTabSegment(next),
            },
            search,
          });
        }}
        onRequestMenu={() => setOpenMobile(true)}
        editing={editing}
        itemEditing={itemEditing}
        items={assignAction.eligibleItems}
        eventDateOptions={eventDateOptions}
        eventDateIds={edit?.eventDateIds ?? EMPTY_EVENT_DATE_IDS}
        datesEditing={datesEditing}
        relatedEditing={relatedEditing}
        notesEditing={notesEditing}
        historyPaging={historyPaging}
        defaultFieldsExpanded={false}
      />
      {edit ? (
        <>
          <AssignItemDialog
            open={assignOpen}
            onOpenChange={setAssignOpen}
            attendeeName={data.attendee.name}
            attendeeDisplayId={data.attendee.displayId}
            eligibleItems={assignAction.eligibleItems}
            approvalEnabled={false}
            busy={assignAction.busy}
            onAssign={(specs) => {
              void assignAction.assign(specs).then((ok) => {
                if (ok) setAssignOpen(false);
              });
            }}
          />
          <AddRelatedDialog
            open={relatedAddOpen}
            onOpenChange={setRelatedAddOpen}
            hideTrigger
            selfId={edit.attendeeId}
            candidates={relatedActions.candidates}
            relatedIds={relatedIds}
            addRelatedAttendee={relatedActions.addRelated}
            onAdded={model.refetch}
          />
          <EditRelationDialog
            open={editTarget !== null}
            onOpenChange={(next) => {
              if (!next) setEditTarget(null);
            }}
            attendeeName={editTarget?.name ?? ""}
            initialRelationType={editTarget?.relationType ?? null}
            busy={relatedActions.busyId !== null}
            onSubmit={(relationType) =>
              editTarget
                ? relatedActions.editRelation(
                    editTarget.id,
                    editTarget.attendeeId,
                    relationType,
                  )
                : Promise.resolve(false)
            }
          />
        </>
      ) : null}
    </>
  );
};
