import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./attendee-detail-page-icons";

/**
 * Static replica of the event sidebar shown in the attendee-detail reference.
 * Presentational chrome only (no routing/data) so the page matches the
 * screenshots exactly. Collapses to an off-canvas drawer below 900px.
 */

const GUESTLISTS: { label: string; badge: number; active?: boolean }[] = [
  { label: "Crew", badge: 88 },
  { label: "Guests", badge: 124, active: true },
  { label: "Artists", badge: 36 },
  { label: "Press", badge: 12 },
  { label: "Sponsors", badge: 24 },
  { label: "Volunteers", badge: 56 },
];

const SbLink = ({
  icon,
  iconClassName,
  label,
  badge,
  active,
  muted,
  trailing,
}: {
  icon?: IconName | undefined;
  iconClassName?: string | undefined;
  label: string;
  badge?: number | undefined;
  active?: boolean | undefined;
  muted?: boolean | undefined;
  trailing?: ReactNode | undefined;
}) => (
  <div
    className={cn(
      "flex items-center gap-2 rounded-md px-2 py-1 text-xs",
      active
        ? "bg-sb-active font-medium text-foreground"
        : muted
          ? "text-text-3"
          : "text-foreground",
    )}
  >
    {icon ? (
      <Icon
        name={icon}
        size={14}
        className={cn(
          active ? "text-foreground" : muted ? "text-text-3" : "text-text-2",
          iconClassName,
        )}
      />
    ) : null}
    <span className="flex-1 truncate">{label}</span>
    {badge !== undefined ? (
      <span className="text-or text-text-3 tabular-nums">{badge}</span>
    ) : null}
    {trailing}
  </div>
);

const SectionHeader = ({ label }: { label: string }) => (
  <div className="flex items-center gap-1.5 px-2 py-1 font-medium text-text-3 text-xxs">
    <Icon name="ic-chev-down" size={9} className="text-text-4" />
    {label}
  </div>
);

export const AttendeeDetailPageSidebar = ({ open }: { open?: boolean }) => (
  <aside
    className={cn(
      "z-[60] flex min-h-0 select-none flex-col bg-sb-bg px-2 pt-2",
      "max-[900px]:fixed max-[900px]:inset-y-0 max-[900px]:left-0 max-[900px]:w-62 max-[900px]:pt-2.5 max-[900px]:shadow-xl max-[900px]:transition-transform",
      open ? "max-[900px]:translate-x-0" : "max-[900px]:-translate-x-full",
    )}
  >
    {/* Event switcher */}
    <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
      <span className="grid size-5.5 place-items-center rounded-md bg-primary font-semibold text-primary-foreground text-xxs">
        M
      </span>
      <span className="flex-1 font-medium text-foreground">
        Mainstage Fest 2026
      </span>
      <Icon name="ic-chev-down" size={14} className="text-text-3" />
    </div>

    {/* Primary nav */}
    <div className="mt-1 flex flex-col">
      <SbLink icon="ic-back" label="Events" muted />
      <SbLink icon="ic-overview" label="Overview" />
      <SbLink
        icon="st-attendees"
        iconClassName="text-status-green"
        label="Attendees"
        badge={412}
        trailing={
          <Icon name="ic-chev" size={12} className="rotate-90 text-text-3" />
        }
      />
      <div className="relative ml-3.5 mt-0.5 mb-1 pl-3 before:absolute before:top-1 before:bottom-1 before:left-0 before:w-px before:bg-border-3 before:content-['']">
        {GUESTLISTS.map((list) => (
          <SbLink
            key={list.label}
            label={list.label}
            badge={list.badge}
            active={list.active}
          />
        ))}
      </div>
    </div>

    {/* Resources */}
    <div className="mt-2.5 flex flex-col">
      <SectionHeader label="Resources" />
      <SbLink icon="ic-items" label="Items" />
      <SbLink icon="ic-briefings" label="Briefings" />
      <SbLink icon="ic-templates" label="Templates" />
    </div>

    {/* Operations */}
    <div className="mt-2.5 flex flex-col">
      <SectionHeader label="Operations" />
      <SbLink icon="ic-checkin" label="Check-in" />
      <SbLink icon="ic-activity" label="Activity" />
    </div>

    {/* Manage */}
    <div className="mt-2.5 flex flex-col">
      <SectionHeader label="Manage" />
      <SbLink icon="ic-reports" label="Reports" />
      <SbLink icon="ic-members" label="Members" badge={8} />
      <SbLink icon="ic-settings" label="Settings" />
    </div>

    <div className="flex-1" />

    {/* User footer */}
    <div className="-mx-2 flex items-center gap-2 border-border-2 border-t px-3 py-2">
      <span className="grid size-5.5 place-items-center rounded-full bg-status-orange-soft font-semibold text-or text-status-orange-fg">
        JM
      </span>
      <span className="flex-1 text-xs">Jonas Marik</span>
      <button
        type="button"
        aria-label="Account menu"
        className="rounded-sm px-1.5 py-0.5 text-text-3"
      >
        <Icon name="ic-dots" size={14} />
      </button>
    </div>
  </aside>
);
