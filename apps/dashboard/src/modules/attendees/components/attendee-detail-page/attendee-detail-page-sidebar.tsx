import { cn } from "@runsheet/ui/lib/utils";
import {
  ActivityIcon,
  ArrowLeftIcon,
  BarChart3Icon,
  BoxesIcon,
  BriefcaseBusinessIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  CopyIcon,
  LayoutDashboardIcon,
  MoreHorizontalIcon,
  SettingsIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

/**
 * Static replica of the event sidebar shown in the attendee-detail reference.
 * Presentational chrome only (no routing/data) so the page matches the
 * screenshots exactly. Collapses to an off-canvas story menu below 900px.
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
  icon?: LucideIcon | undefined;
  iconClassName?: string | undefined;
  label: string;
  badge?: number | undefined;
  active?: boolean | undefined;
  muted?: boolean | undefined;
  trailing?: ReactNode | undefined;
}) => {
  const LinkIcon = icon;
  return (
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
      {LinkIcon ? (
        <span
          className={cn(
            active ? "text-foreground" : muted ? "text-text-3" : "text-text-2",
            iconClassName,
          )}
        >
          <LinkIcon className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
      <span className="flex-1 truncate">{label}</span>
      {badge !== undefined ? (
        <span className="text-or text-text-3 tabular-nums">{badge}</span>
      ) : null}
      {trailing}
    </div>
  );
};

const SectionHeader = ({ label }: { label: string }) => (
  <div className="flex items-center gap-1.5 px-2 py-1 font-medium text-text-3 text-xxs">
    <ChevronDownIcon className="size-2.5 text-text-4" aria-hidden="true" />
    {label}
  </div>
);

export const AttendeeDetailPageSidebar = ({ open }: { open?: boolean }) => (
  <aside
    className={cn(
      "z-[60] flex min-h-0 select-none flex-col bg-sb-bg px-2 pt-2",
      "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:w-62 max-lg:pt-2.5 max-lg:shadow-xl max-lg:transition-transform",
      open ? "max-lg:translate-x-0" : "max-lg:-translate-x-full",
    )}
  >
    {/* Event switcher */}
    <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
      <span className="grid size-6 place-items-center rounded-md bg-primary font-semibold text-primary-foreground text-xxs">
        M
      </span>
      <span className="flex-1 font-medium text-foreground">
        Mainstage Fest 2026
      </span>
      <ChevronDownIcon className="size-3.5 text-text-3" aria-hidden="true" />
    </div>

    {/* Primary nav */}
    <div className="mt-1 flex flex-col">
      <SbLink icon={ArrowLeftIcon} label="Events" muted />
      <SbLink icon={LayoutDashboardIcon} label="Overview" />
      <SbLink
        icon={UsersIcon}
        iconClassName="text-status-green"
        label="Attendees"
        badge={412}
        trailing={
          <ChevronRightIcon className="size-3 rotate-90 text-text-3" />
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
      <SbLink icon={BoxesIcon} label="Items" />
      <SbLink icon={BriefcaseBusinessIcon} label="Briefings" />
      <SbLink icon={CopyIcon} label="Templates" />
    </div>

    {/* Operations */}
    <div className="mt-2.5 flex flex-col">
      <SectionHeader label="Operations" />
      <SbLink icon={CheckCircle2Icon} label="Check-in" />
      <SbLink icon={ActivityIcon} label="Activity" />
    </div>

    {/* Manage */}
    <div className="mt-2.5 flex flex-col">
      <SectionHeader label="Manage" />
      <SbLink icon={BarChart3Icon} label="Reports" />
      <SbLink icon={ClipboardCheckIcon} label="Members" badge={8} />
      <SbLink icon={SettingsIcon} label="Settings" />
    </div>

    <div className="flex-1" />

    {/* User footer */}
    <div className="-mx-2 flex items-center gap-2 border-border-2 border-t px-3 py-2">
      <span className="grid size-6 place-items-center rounded-full bg-status-orange-soft font-semibold text-or text-status-orange-fg">
        JM
      </span>
      <span className="flex-1 text-xs">Jonas Marik</span>
      <button
        type="button"
        aria-label="Account menu"
        className="rounded-sm px-1.5 py-0.5 text-text-3"
      >
        <MoreHorizontalIcon className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  </aside>
);
