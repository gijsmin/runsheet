import type { AnyRouteMatch, LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

export type WorkspaceSection =
  | "events"
  | "partners"
  | "activity"
  | "members"
  | "roles"
  | "settings"
  | "billing"
  | "unknown";

export type RouteShellAction =
  | { type: "createEvent" }
  | { type: "createOrder" }
  | { type: "createAttendee" }
  | { type: "editEvent" };

export type RouteShellCrumb = {
  label: string;
  to?: LinkProps["to"] | undefined;
  params?: LinkProps["params"] | undefined;
};

export type RouteShellMatch = Pick<
  AnyRouteMatch,
  "id" | "loaderData" | "staticData" | "params"
>;

/** Context passed to route-shell metadata resolvers for title, breadcrumbs, and actions only. */
export type RouteShellResolverContext = {
  matches: readonly RouteShellMatch[];
  currentMatch: RouteShellMatch;
};

export type RouteShellResolver<T> =
  | T
  | ((context: RouteShellResolverContext) => T);

/** Which sidebar chrome a route renders inside the authenticated shell. */
type SidebarVariant = "workspace" | "event";

/**
 * Which surface treatment a route wraps its children in. `default` uses the
 * standard `SidebarInset` + topbar + `max-w-7xl` padding. `workspace` renders
 * `{children}` directly as a sibling of the sidebar (the children are then
 * responsible for their own surface — typically a `WorkspaceRoot` from
 * `@runsheet/ui`). `fullscreen` renders `{children}` with NO workspace
 * sidebar/inset at all — for self-contained pages that bring their own chrome
 * (e.g. the attendee detail page renders its own sidebar + panel).
 */
export type SurfaceVariant = "default" | "workspace" | "fullscreen";

export type RouteShellConfig = {
  title?: RouteShellResolver<string> | undefined;
  documentTitle?: RouteShellResolver<string> | undefined;
  breadcrumbs?: RouteShellResolver<RouteShellCrumb[]> | undefined;
  actions?: RouteShellResolver<RouteShellAction[]> | undefined;
  /** Declares the sidebar a route mounts under; defaults to the workspace sidebar. */
  sidebar?: SidebarVariant | undefined;
  /**
   * Declares the surface treatment a route wraps its children in. Deepest
   * match wins; defaults to `"default"` when no match declares one. May be a
   * resolver so a route can pick its surface from params (e.g. the attendees
   * route is `fullscreen` for an open attendee detail, `workspace` otherwise).
   */
  surface?: RouteShellResolver<SurfaceVariant> | undefined;
};

/** Event boundary fields the event sidebar reads from the shell route loader data. */
export type EventSidebarData = {
  id: string;
  slug: string;
  name: string;
  status: string;
  permissions: readonly string[];
  image: { url: string } | null;
};

/**
 * Resolved sidebar state for the active route. The event variant carries three
 * states so the shell can render a skeleton while the event loads, the event
 * sidebar once resolved, and fall back to the workspace sidebar when the event is
 * missing/forbidden/soft-deleted (not-found-safe — identical to the loaded shell).
 */
export type SidebarResolution =
  | { variant: "workspace" }
  | { variant: "event"; state: "pending" }
  | { variant: "event"; state: "ready"; event: EventSidebarData }
  | { variant: "event"; state: "absent" };

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    workspaceSection?: WorkspaceSection | undefined;
    routeShell?: RouteShellConfig | undefined;
  }
}

export type ResolvedRouteShell = {
  actions: RouteShellAction[];
  breadcrumbs: RouteShellCrumb[];
  documentTitle: string;
  title: string;
  workspaceSection: WorkspaceSection;
  sidebar: SidebarResolution;
  /** Resolved surface variant; always concrete. */
  surface: SurfaceVariant;
};

export type RouteShellSlotName = "primary" | "secondary";

type RouteShellSlotEntry = {
  ownerId: string;
  node: ReactNode;
  scopeKey: string;
};

export type RouteShellSlotState = Record<
  RouteShellSlotName,
  RouteShellSlotEntry | null
>;

export type RouteShellSlotAction =
  | {
      type: "set";
      ownerId: string;
      slot: RouteShellSlotName;
      node: ReactNode;
      scopeKey: string;
    }
  | {
      type: "clear";
      ownerId: string;
      slot: RouteShellSlotName;
      /**
       * When set, the clear only applies if the stored slot was registered under
       * the same scope — so a stale cleanup from a previous route scope cannot
       * wipe a registration the same owner just made under the current scope.
       */
      scopeKey?: string;
    }
  | { type: "reset" };
