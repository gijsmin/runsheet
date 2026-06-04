import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { Link } from "@tanstack/react-router";
import { MoreHorizontalIcon } from "lucide-react";
import { ATTENDEES_DRAWER_TO } from "@/modules/attendees/components/attendee-detail-tabs";
import type { AttendeeRelated } from "@/modules/attendees/lib/attendee-detail-records";
import {
  getAttendeeStatusLabelKey,
  getAttendeeStatusTone,
} from "@/modules/attendees/lib/attendee-detail-status";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { formatRelatedAttendeeMetadata } from "@/modules/attendees/lib/related-attendee-display";
import {
  isRelationTypeKey,
  relationTypeLabelKey,
} from "@/modules/attendees/lib/relation-type";

export const RelatedAttendeesList = ({
  canManage,
  eventSlug,
  relatedAttendees,
  removingId,
  workspaceSlug,
  onRemove,
}: {
  canManage: boolean;
  eventSlug: string;
  relatedAttendees: readonly AttendeeRelated[];
  removingId: string | null;
  workspaceSlug: string;
  onRemove: (link: AttendeeRelated) => void;
}) => {
  const t = useTranslation();
  const relationLabel = (value: string | null): string | null => {
    if (!value) return null;
    if (isRelationTypeKey(value)) {
      return t(relationTypeLabelKey(value) as TranslationKey);
    }
    return value;
  };

  // Empty state is owned by the parent section (so the add action can live in
  // the empty row); this list only renders populated rows.
  if (relatedAttendees.length === 0) return null;

  return (
    <ul className="overflow-hidden rounded-[10px] border border-border-2">
      {relatedAttendees.map((link) => {
        const status = link.attendee.status;
        const showStatus =
          status === "PENDING" ||
          status === "APPROVED" ||
          status === "DECLINED";
        const removing = removingId === link.id;
        return (
          <li
            key={link.id}
            className="group relative grid min-w-0 grid-cols-[26px_minmax(0,1fr)_auto_24px] items-center gap-2.5 border-border-1 border-b px-3.5 py-2.5 transition-colors last:border-b-0 hover:bg-hover"
          >
            {/* Full-row overlay link to the related attendee's clean URL,
                scoped to their guestlist; the overflow action sits above it. */}
            <Link
              to={ATTENDEES_DRAWER_TO}
              params={{
                workspaceSlug,
                eventSlug,
                drawerSegment: link.attendee.guestlist.slug,
                drawerDetailSegment: link.attendee.displayId,
                drawerTabSegment: undefined,
              }}
              search={DEFAULT_ATTENDEE_LIST_SEARCH}
              aria-label={t("attendees.related.openAria", {
                name: link.attendee.name,
              })}
              className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand-soft focus-visible:ring-inset"
            />
            <SeededAvatar
              name={link.attendee.name}
              seed={link.attendee.id}
              size="xs"
              className="size-[26px] text-or"
            />
            <span className="min-w-0">
              <span className="block truncate font-medium text-foreground text-sm">
                {link.attendee.name}
              </span>
              <span className="block truncate text-text-3 text-xs leading-tight">
                {formatRelatedAttendeeMetadata({
                  relation: relationLabel(link.relationType),
                  guestlistName: link.attendee.guestlist.name,
                  displayId: link.attendee.displayId,
                })}
              </span>
            </span>
            {showStatus ? (
              <StatusBadge
                tone={getAttendeeStatusTone(status)}
                label={t(getAttendeeStatusLabelKey(status))}
              />
            ) : (
              <span aria-hidden="true" />
            )}
            {canManage ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="relative z-10 size-6 text-text-3 hover:text-foreground"
                      disabled={removing}
                      aria-label={t("attendees.related.removeAria", {
                        name: link.attendee.name,
                      })}
                    />
                  }
                >
                  <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={removing}
                    onClick={() => onRemove(link)}
                  >
                    {t("attendees.related.remove")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ul>
  );
};
