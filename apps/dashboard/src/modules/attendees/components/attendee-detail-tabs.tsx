import { useTranslation } from "@runsheet/i18n";
import { LockIcon } from "lucide-react";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import type { AttendeeDrawerTab } from "@/modules/attendees/lib/parse-attendee-route";

export const ATTENDEES_DRAWER_TO =
  "/$workspaceSlug/events/$eventSlug/attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}" as const;

/** Tab path segment per drawer tab; `overview` is the default (no tab segment,
 *  e.g. `/attendees/crew/CRW-12`). */
const TAB_PATH_SEGMENT: Record<AttendeeDrawerTab, string | undefined> = {
  overview: undefined,
  items: "items",
  remarks: "remarks",
  activity: "activity",
};

type AttendeeDetailTabsProps = {
  workspaceSlug: string;
  eventSlug: string;
  /** Guestlist scope slug (`all` or a guestlist slug) the links stay on. */
  guestlistSlug: string;
  /** Rendered display id of the open attendee (`CRW-12`). */
  attendeeDisplayId: string;
  activeTab: AttendeeDrawerTab;
  counts?: Partial<
    Record<Exclude<AttendeeDrawerTab, "overview">, number | null>
  >;
};

const TABS: readonly AttendeeDrawerTab[] = [
  "overview",
  "items",
  "remarks",
  "activity",
];

const TAB_LABEL_KEY = {
  overview: "attendees.detail.tabs.overview",
  items: "attendees.detail.tabs.items",
  remarks: "attendees.detail.tabs.remarks",
  activity: "attendees.detail.tabs.activity",
} as const;

/**
 * Drawer tab strip (Overview / Items / Notes / Activity) for the attendee detail
 * pane (spec 0029 §UI Notes; design `DetailTabs`). Each tab is route-addressable
 * via the `{-$drawerTabSegment}` path segment, keyed to the open attendee's
 * display id and the current guestlist scope slug — so a tab URL reads
 * `/attendees/crew/CRW-12/notes`. The active link carries the list search so
 * tabbing/closing never resets the filter. `DrawerTabLink`'s default "link"
 * variant marks the active tab with `aria-current="page"` (spec 0029 §UI Notes
 * accessibility).
 */
export const AttendeeDetailTabs = ({
  workspaceSlug,
  eventSlug,
  guestlistSlug,
  attendeeDisplayId,
  activeTab,
  counts,
}: AttendeeDetailTabsProps) => {
  const t = useTranslation();

  return (
    <div className="flex shrink-0 gap-5 border-border-1 border-b px-5">
      {TABS.map((tab) => {
        const active = activeTab === tab;
        return (
          <DrawerTabLink
            key={tab}
            active={active}
            // Design `DetailTabs`: the active tab is dark with a dark underline
            // (not the shared brand underline).
            className={active ? "border-foreground" : undefined}
            to={ATTENDEES_DRAWER_TO}
            params={{
              workspaceSlug,
              eventSlug,
              drawerSegment: guestlistSlug,
              drawerDetailSegment: attendeeDisplayId,
              drawerTabSegment: TAB_PATH_SEGMENT[tab],
            }}
            // Carry the list filters so tabbing/closing never resets the search.
            search={(current) => ({
              search: current.search ?? DEFAULT_ATTENDEE_LIST_SEARCH.search,
              status: current.status ?? DEFAULT_ATTENDEE_LIST_SEARCH.status,
            })}
          >
            <span className="inline-flex items-center gap-1.5">
              {t(TAB_LABEL_KEY[tab])}
              {tab === "remarks" ? (
                <LockIcon
                  className="size-3 text-text-3"
                  aria-label={t("attendees.remarks.internalOnlyAria")}
                />
              ) : null}
              {tab === "overview" ? null : (
                <TabCountBadge count={counts?.[tab]} />
              )}
            </span>
          </DrawerTabLink>
        );
      })}
    </div>
  );
};

const TabCountBadge = ({ count }: { count: number | null | undefined }) => {
  if (count === undefined || count === null || count <= 0) return null;
  return (
    <span className="inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-surface-3 px-1.5 text-[10.5px] font-medium text-text-3 leading-none tabular-nums">
      {count}
    </span>
  );
};
