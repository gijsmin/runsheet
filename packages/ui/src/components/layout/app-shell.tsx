import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "../ui/sidebar";

/**
 * Operator app shell: a navigation sidebar beside an inset content area, on a
 * full-height (`h-svh`) wrapper. Pass a composed `<Sidebar>` (with its
 * header/menu/footer) as `sidebar`; the page — its own topbar plus body —
 * goes in `children`. Wraps both in the `SidebarProvider` context the Sidebar
 * primitives need, so callers don't have to.
 */
export const AppShell = ({
  sidebar,
  children,
  className,
}: {
  sidebar: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <SidebarProvider className={className}>
    {sidebar}
    <SidebarInset>{children}</SidebarInset>
  </SidebarProvider>
);
