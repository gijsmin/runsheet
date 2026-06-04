import { useTranslation } from "@runsheet/i18n";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import { AddRelatedDialog } from "@/modules/attendees/components/attendee-related-section/add-related-dialog";
import { RelatedAttendeesList } from "@/modules/attendees/components/attendee-related-section/related-attendees-list";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section/types";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import type { AttendeeRelated } from "@/modules/attendees/lib/attendee-detail-records";

export type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section/types";

export type AttendeeRelatedSectionProps = {
  selfId: string;
  /** Route params for the row link to each related attendee's clean URL. */
  workspaceSlug: string;
  eventSlug: string;
  relatedAttendees: readonly AttendeeRelated[];
  /** Same-event attendees the picker draws from (server re-enforces same-event). */
  candidates: readonly RelatedCandidate[];
  /** `attendee.related.manage` gates add/remove; view-only otherwise. */
  canManage: boolean;
  addRelatedAttendee: (input: AddRelatedAttendeeInput) => Promise<unknown>;
  removeRelatedAttendee: (relatedAttendeeId: string) => Promise<unknown>;
  onChanged: () => void;
};

/**
 * Related-attendees list inside the Overview tab (spec 0029 §UI Notes — there is
 * no standalone Related tab). Lists same-event links (name + display ID +
 * optional relation type) with add (a same-event picker excluding self +
 * already-related) and remove for `attendee.related.manage`. The backend stays
 * authoritative on same-event/self-link/duplicate rules.
 */
export const AttendeeRelatedSection = ({
  selfId,
  workspaceSlug,
  eventSlug,
  relatedAttendees,
  candidates,
  canManage,
  addRelatedAttendee,
  removeRelatedAttendee,
  onChanged,
}: AttendeeRelatedSectionProps) => {
  const t = useTranslation();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const relatedIds = useMemo(
    () => new Set(relatedAttendees.map((link) => link.attendee.id)),
    [relatedAttendees],
  );

  const removeRelated = (link: AttendeeRelated) => {
    setRemovingId(link.id);
    void removeRelatedAttendee(link.attendee.id)
      .then(() => {
        toast.success(t("attendees.related.removeSuccess"));
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.related.removeError"));
      })
      .finally(() => setRemovingId(null));
  };

  const isEmpty = relatedAttendees.length === 0;
  const addDialog = canManage ? (
    <AddRelatedDialog
      selfId={selfId}
      candidates={candidates}
      relatedIds={relatedIds}
      addRelatedAttendee={addRelatedAttendee}
      onAdded={onChanged}
    />
  ) : undefined;

  return (
    <DrawerSection
      title={t("attendees.overview.relatedTitle")}
      // When empty, the add action lives inside the empty row; otherwise it sits
      // in the section header next to the list.
      action={isEmpty ? undefined : addDialog}
    >
      {isEmpty ? (
        <AttendeeSectionEmpty
          label={t("attendees.related.emptyTitle")}
          action={addDialog}
        />
      ) : (
        <RelatedAttendeesList
          canManage={canManage}
          eventSlug={eventSlug}
          relatedAttendees={relatedAttendees}
          removingId={removingId}
          workspaceSlug={workspaceSlug}
          onRemove={removeRelated}
        />
      )}
    </DrawerSection>
  );
};
