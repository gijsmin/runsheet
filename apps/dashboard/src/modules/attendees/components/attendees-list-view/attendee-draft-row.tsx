import { useTranslation } from "@runsheet/i18n";
import { StatusCircle } from "@runsheet/ui/components/data-display/status-circle";

/**
 * Temporary "New attendee" draft row shown while the create pane is open. It is
 * pinned at the top of the list body (not part of the virtualized/grouped
 * table) and tracks the live-typed name; the saved attendee lands in its real
 * status group once created. Non-interactive — the create pane owns the draft.
 */
export const AttendeeDraftRow = ({
  name,
  guestlistName,
}: {
  name: string;
  guestlistName: string;
}) => {
  const t = useTranslation();
  const displayName = name.trim() || t("attendees.create.draftName");

  return (
    <div
      className="flex h-10 min-h-10 items-center gap-3 border-border-1 border-b bg-brand-soft/60 px-3 text-xs sm:px-4 dark:bg-brand-soft/40"
      aria-current="true"
      data-testid="attendee-draft-row"
    >
      <StatusCircle status="pending" />
      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
        {displayName}
      </span>
      {guestlistName.length > 0 ? (
        <span className="shrink-0 text-text-3">{guestlistName}</span>
      ) : null}
      <span className="shrink-0 rounded-full border border-border-2 bg-surface px-2 py-0.5 text-or text-text-3">
        {t("attendees.create.draftBadge")}
      </span>
    </div>
  );
};
