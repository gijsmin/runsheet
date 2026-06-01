import { useTranslation } from "@runsheet/i18n";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
} from "@runsheet/ui/components/ui/sidebar";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";

/** A single nav-row skeleton matching `SidebarMenuButton size="compact"` (h-7, 14px icon). */
const NavRowSkeleton = () => (
  <div className="flex h-7 items-center gap-1.5 rounded-md px-2">
    <Skeleton className="size-3.5 shrink-0 rounded-sm" />
    <Skeleton className="h-3 w-[55%]" />
  </div>
);

/** Stable keys for the fixed set of skeleton rows (max group size is 3). */
const ROW_KEYS = ["row-1", "row-2", "row-3"] as const;

/** N compact nav-row skeletons stacked with the menu's row gap. */
const NavRowSkeletons = ({ count }: { count: number }) => (
  <div className="flex flex-col gap-1">
    {ROW_KEYS.slice(0, count).map((key) => (
      <NavRowSkeleton key={key} />
    ))}
  </div>
);

/** Labelled group skeleton: a muted label placeholder over N nav-row skeletons. */
const GroupSkeleton = ({ count }: { count: number }) => (
  <SidebarGroup>
    <SidebarGroupLabel>
      <Skeleton className="h-3 w-16" />
    </SidebarGroupLabel>
    <SidebarGroupContent>
      <NavRowSkeletons count={count} />
    </SidebarGroupContent>
  </SidebarGroup>
);

/**
 * Full-shape event sidebar skeleton shown while the event resolves. Row heights and
 * counts mirror the resolved `EventSidebar` (h-8 switcher, h-7 back link and nav
 * rows, h-12 footer) so the sidebar does not shift when the event mounts.
 */
export const EventSidebarSkeleton = () => {
  const t = useTranslation();

  return (
    <Sidebar aria-busy="true">
      <span className="sr-only">{t("events.shell.nav.loading")}</span>
      <SidebarHeader>
        <div className="flex h-8 items-center gap-2 rounded-md px-2">
          <Skeleton className="size-6 shrink-0 rounded-md" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex h-7 items-center gap-1.5 rounded-md px-2">
          <Skeleton className="size-3.5 shrink-0 rounded-sm" />
          <Skeleton className="h-3 w-20" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <NavRowSkeletons count={2} />
          </SidebarGroupContent>
        </SidebarGroup>
        <GroupSkeleton count={3} />
        <GroupSkeleton count={2} />
        <GroupSkeleton count={3} />
      </SidebarContent>
      <SidebarFooter>
        <div className="flex h-12 items-center gap-2 rounded-md px-2">
          <Skeleton className="size-8 shrink-0 rounded-lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-2.5 w-32" />
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};
