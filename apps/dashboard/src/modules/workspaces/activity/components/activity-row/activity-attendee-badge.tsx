import { Link } from "@tanstack/react-router";
import { UserIcon } from "lucide-react";
import { ATTENDEES_DRAWER_TO } from "@/modules/attendees/components/attendee-detail-tabs";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";

const badgeClassName =
  "inline-flex min-w-0 items-center gap-1.5 rounded border border-border-2 px-1.5 py-0.5 text-or text-text-2";

/**
 * Identifies the attendee an attendee-targeted activity row is about, for feeds
 * that span attendees (workspace/member). Links to the attendee drawer (in the
 * all-guestlists scope) when the row's event slug is available; otherwise renders
 * a plain chip so the name is still shown.
 */
export const ActivityAttendeeBadge = ({
  attendee,
  eventSlug,
  workspaceSlug,
}: {
  attendee: { id: string; name: string; displayId: string };
  eventSlug: string | null | undefined;
  workspaceSlug: string;
}) => {
  const label = (
    <>
      <UserIcon className="size-2.5 shrink-0 text-text-3" aria-hidden="true" />
      <span className="truncate">{attendee.name}</span>
    </>
  );

  if (!eventSlug) {
    return <span className={badgeClassName}>{label}</span>;
  }

  return (
    <Link
      to={ATTENDEES_DRAWER_TO}
      params={{
        workspaceSlug,
        eventSlug,
        drawerSegment: "all",
        drawerDetailSegment: attendee.displayId,
        drawerTabSegment: undefined,
      }}
      search={DEFAULT_ATTENDEE_LIST_SEARCH}
      className={`${badgeClassName} hover:bg-muted hover:text-foreground`}
      onClick={(clickEvent) => clickEvent.stopPropagation()}
    >
      {label}
    </Link>
  );
};
