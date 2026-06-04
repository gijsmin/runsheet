import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { ChevronLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  HeaderEmail,
  HeaderName,
} from "@/modules/attendees/components/attendee-detail-header-inline-fields";
import {
  buildAttendeeHeaderSubtitleSegments,
  buildHeaderItemPillStyle,
} from "@/modules/attendees/lib/attendee-detail-header-model";
import {
  getAttendeeStatusLabelKey,
  getAttendeeStatusTone,
} from "@/modules/attendees/lib/attendee-detail-status";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

/** Assigned-item credential shown as a soft pill under the attendee name. */
type AttendeeDetailHeaderItemBadge = {
  key: string;
  label: string;
  color: string | null;
};

type AttendeeDetailHeaderProps = {
  name: string;
  email: string | null;
  displayId: string;
  attendeeId: string;
  /** Guestlist name — the first segment of the identity subtitle. */
  guestlistName: string;
  /** Role/company value (resolved by the drawer), shown between guestlist and id. */
  subtitleDetail: string | null;
  status: AttendeeStatusGroup;
  /** Assigned-item credentials rendered as soft color pills (VIP, Parking, …). */
  itemBadges: readonly AttendeeDetailHeaderItemBadge[];
  /** Short name of a linked attendee for the "Related · {name}" pill, or null. */
  relatedLabel: string | null;
  /** `attendee.update` + not archived: name/email edit inline (backend stays authoritative). */
  canEdit: boolean;
  /** Persists the inline name edit; rejects on failure (mapped to inline error + toast). */
  onSaveName: (value: string) => Promise<unknown>;
  /** Persists the inline email edit (`null` clears it). */
  onSaveEmail: (value: string | null) => Promise<unknown>;
  /** Optional overflow (⋯) menu rendered next to the close button (delete/change list). */
  actions?: ReactNode;
  onClose: () => void;
};

/**
 * Identity-first attendee drawer header (design `AttendeeDetailHeader`; CONFIRMED
 * PRODUCT DECISION — name + email edit inline here, not in the Overview grid): a
 * 40px deterministic avatar, the click-to-edit name, an editable email line, a
 * `guestlist · role · display-id` subtitle, then a badge row carrying the status
 * pill, assigned-item credentials, and an optional related-attendee pill. Scoped
 * action icons (overflow + close) sit top-right on desktop; mobile gets a back
 * button. When the viewer lacks `attendee.update` or the event is archived, name
 * and email render as static text with no edit affordance.
 */
export const AttendeeDetailHeader = ({
  name,
  email,
  displayId,
  attendeeId,
  guestlistName,
  subtitleDetail,
  status,
  itemBadges,
  relatedLabel,
  canEdit,
  onSaveName,
  onSaveEmail,
  actions,
  onClose,
}: AttendeeDetailHeaderProps) => {
  const t = useTranslation();
  const statusLabel = t(getAttendeeStatusLabelKey(status));
  const subtitleSegments = buildAttendeeHeaderSubtitleSegments({
    guestlistName,
    subtitleDetail,
    displayId,
  });

  return (
    <div className="shrink-0">
      <div className="flex h-11 items-center justify-between border-border-1 border-b bg-canvas px-3 lg:hidden">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 rounded-md px-2 py-1.5 font-medium text-sm text-text-2 transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
          {t("attendees.detail.close")}
        </button>
        {actions}
      </div>
      <div className="relative border-border-1 border-b bg-canvas px-5 pt-4 pb-4">
        <div className="absolute top-3.5 right-4 hidden items-center gap-1 lg:flex">
          {actions}
          <WorkspaceCloseButton
            onClick={onClose}
            label={t("attendees.detail.close")}
            className="size-7 border border-border-2 bg-surface text-text-3 shadow-xs hover:bg-surface hover:text-foreground"
          />
        </div>
        <div className="flex min-w-0 items-start gap-3 pr-16">
          <SeededAvatar
            name={name}
            seed={attendeeId}
            className="size-10 shrink-0 text-sm"
          />
          <div className="min-w-0 flex-1">
            <HeaderName name={name} canEdit={canEdit} onSave={onSaveName} />
            <HeaderEmail email={email} canEdit={canEdit} onSave={onSaveEmail} />
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-text-3 text-xs">
              {subtitleSegments.map((segment, index) => (
                <SubtitleSegment
                  key={`${segment}-${index}`}
                  label={segment}
                  isDisplayId={index === subtitleSegments.length - 1}
                  showSeparator={index > 0}
                />
              ))}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StatusBadge
                tone={getAttendeeStatusTone(status)}
                label={statusLabel}
                className="h-[22px] rounded-full px-2 text-[11px]"
              />
              {itemBadges.map((badge) => (
                <HeaderItemPill
                  key={badge.key}
                  label={badge.label}
                  color={badge.color}
                />
              ))}
              {relatedLabel ? (
                <span className="inline-flex h-[22px] max-w-[12rem] items-center truncate rounded-full border border-border-2 bg-surface-2 px-2 text-[11px] text-text-2">
                  {t("attendees.detail.relatedBadge", { name: relatedLabel })}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SubtitleSegment = ({
  label,
  isDisplayId,
  showSeparator,
}: {
  label: string;
  isDisplayId: boolean;
  showSeparator: boolean;
}) => (
  <>
    {showSeparator ? (
      <span aria-hidden="true" className="text-text-4">
        ·
      </span>
    ) : null}
    <span
      className={
        isDisplayId ? "shrink-0 font-mono tabular-nums" : "min-w-0 truncate"
      }
    >
      {label}
    </span>
  </>
);

const HeaderItemPill = ({
  label,
  color,
}: {
  label: string;
  color: string | null;
}) => {
  return (
    <span
      className="inline-flex h-[22px] max-w-[10rem] items-center rounded-full border px-2 font-medium text-[11px]"
      style={buildHeaderItemPillStyle(color)}
    >
      <span className="truncate">{label}</span>
    </span>
  );
};
