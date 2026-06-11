import { describe, expect, it } from "vitest";
import {
  MAX_ROUTE_SHELL_BREADCRUMBS,
  readEventShellData,
  readWorkspaceShellData,
  resolveRouteShell,
  resolveSidebar,
  resolveSurface,
  resolveWorkspaceSection,
} from "@/components/shell/route-shell/resolver";
import {
  filterRouteShellSlots,
  reduceRouteShellSlots,
  resolveSlotScopeKey,
} from "@/components/shell/route-shell/slots";
import type {
  RouteShellMatch,
  RouteShellSlotState,
} from "@/components/shell/route-shell/types";

const match = ({
  id,
  staticData = {},
  loaderData,
  params = {},
}: {
  id: string;
  staticData?: RouteShellMatch["staticData"];
  loaderData?: unknown;
  params?: RouteShellMatch["params"];
}): RouteShellMatch => ({
  id,
  loaderData,
  staticData,
  params,
});

describe("resolveRouteShell", () => {
  it("uses deepest route shell metadata and defaults document title from title", () => {
    const routeShell = resolveRouteShell([
      match({
        id: "workspace",
        staticData: {
          routeShell: {
            title: "Workspace",
            documentTitle: "Workspace - Custom",
            breadcrumbs: [{ label: "Workspace" }],
          },
        },
      }),
      match({
        id: "events",
        staticData: {
          routeShell: {
            title: "Events",
            breadcrumbs: [{ label: "Events" }],
          },
        },
      }),
    ]);

    expect(routeShell.title).toBe("Events");
    expect(routeShell.documentTitle).toBe("Events - Runsheet");
    expect(routeShell.breadcrumbs).toEqual([{ label: "Events" }]);
  });

  it("defaults document title from child breadcrumbs over parent document metadata", () => {
    const routeShell = resolveRouteShell([
      match({
        id: "workspace",
        staticData: {
          routeShell: {
            documentTitle: "Workspace - Custom",
          },
        },
      }),
      match({
        id: "events",
        staticData: {
          routeShell: {
            breadcrumbs: [{ label: "Events" }],
          },
        },
      }),
    ]);

    expect(routeShell.title).toBe("Events");
    expect(routeShell.documentTitle).toBe("Events - Runsheet");
  });

  it("lets route resolvers read loader data with fallback labels", () => {
    const routeShell = resolveRouteShell([
      match({
        id: "workspace",
        loaderData: {
          workspace: { name: "Runsheet", slug: "runsheet" },
        },
      }),
      match({
        id: "event",
        loaderData: { event: null },
        staticData: {
          routeShell: {
            title: (context) => readEventShellData(context).name,
            breadcrumbs: (context) => [
              { label: readWorkspaceShellData(context).name },
              { label: readEventShellData(context).name },
            ],
          },
        },
      }),
    ]);

    expect(routeShell.title).toBe("Event");
    expect(routeShell.documentTitle).toBe("Event - Runsheet");
    expect(routeShell.breadcrumbs.map((crumb) => crumb.label)).toEqual([
      "Runsheet",
      "Event",
    ]);
  });

  it("keeps breadcrumbs route-scoped and capped at the two deepest entries", () => {
    const routeShell = resolveRouteShell([
      match({
        id: "event",
        staticData: {
          routeShell: {
            breadcrumbs: [
              { label: "Runsheet" },
              { label: "Workspace" },
              { label: "Events" },
              { label: "Launch night" },
              { label: "Settings" },
              { label: "Items" },
            ],
          },
        },
      }),
    ]);

    expect(routeShell.breadcrumbs).toHaveLength(MAX_ROUTE_SHELL_BREADCRUMBS);
    expect(routeShell.breadcrumbs.map((crumb) => crumb.label)).toEqual([
      "Settings",
      "Items",
    ]);
  });

  it("falls back safely when a resolver throws", () => {
    const routeShell = resolveRouteShell([
      match({
        id: "event",
        staticData: {
          routeShell: {
            title: () => {
              throw new Error("missing loader data");
            },
            breadcrumbs: () => {
              throw new Error("missing loader data");
            },
          },
        },
      }),
    ]);

    expect(routeShell.title).toBe("Runsheet");
    expect(routeShell.documentTitle).toBe("Runsheet");
    expect(routeShell.breadcrumbs).toEqual([{ label: "Runsheet" }]);
  });
});

describe("resolveWorkspaceSection", () => {
  it("uses the deepest workspace section metadata", () => {
    expect(
      resolveWorkspaceSection([
        match({ id: "workspace", staticData: { workspaceSection: "unknown" } }),
        match({ id: "events", staticData: { workspaceSection: "events" } }),
        match({ id: "event", staticData: { workspaceSection: "events" } }),
      ]),
    ).toBe("events");
  });

  it("falls back to unknown when no route declares a section", () => {
    expect(resolveWorkspaceSection([match({ id: "workspace" })])).toBe(
      "unknown",
    );
  });
});

describe("resolveSidebar", () => {
  const eventMatch = (loaderData?: unknown) =>
    match({
      id: "event",
      staticData: { routeShell: { sidebar: "event" } },
      loaderData,
    });

  it("defaults to the workspace sidebar when no route declares a variant", () => {
    expect(resolveSidebar([match({ id: "workspace" })])).toEqual({
      variant: "workspace",
    });
  });

  it("reports pending while the event loader has not resolved", () => {
    expect(resolveSidebar([eventMatch(undefined)])).toEqual({
      variant: "event",
      state: "pending",
    });
  });

  it("returns the resolved event for the ready state", () => {
    const event = {
      id: "evt_1",
      slug: "spring-gala",
      name: "Spring Gala",
      status: "ACTIVE",
      permissions: ["event.view"],
      image: null,
    };
    expect(resolveSidebar([eventMatch({ event })])).toEqual({
      variant: "event",
      state: "ready",
      event,
    });
  });

  it("falls back to absent (not-found-safe) when the resolved event is null", () => {
    expect(resolveSidebar([eventMatch({ event: null })])).toEqual({
      variant: "event",
      state: "absent",
    });
  });
});

describe("resolveSurface", () => {
  it("defaults to the standard surface", () => {
    expect(resolveSurface([match({ id: "workspace" })])).toBe("default");
  });

  it("uses the deepest declared workspace surface", () => {
    expect(
      resolveSurface([
        match({
          id: "event",
          staticData: { routeShell: { surface: "default" } },
        }),
        match({
          id: "items",
          staticData: { routeShell: { surface: "workspace" } },
        }),
      ]),
    ).toBe("workspace");
  });

  it("resolves a function surface from the match params (attendee detail → fullscreen)", () => {
    const surface = (context: {
      currentMatch: RouteShellMatch;
    }): "fullscreen" | "workspace" =>
      (context.currentMatch.params as { detail?: string }).detail
        ? "fullscreen"
        : "workspace";

    expect(
      resolveSurface([
        match({
          id: "attendees",
          staticData: { routeShell: { surface } },
          params: { detail: "GST-21" },
        }),
      ]),
    ).toBe("fullscreen");
    expect(
      resolveSurface([
        match({
          id: "attendees",
          staticData: { routeShell: { surface } },
          params: {},
        }),
      ]),
    ).toBe("workspace");
  });
});

describe("reduceRouteShellSlots", () => {
  const initial: RouteShellSlotState = {
    primary: null,
    secondary: null,
  };

  it("sets, clears, and resets named slot content", () => {
    const first = reduceRouteShellSlots(initial, {
      type: "set",
      ownerId: "page-a",
      slot: "primary",
      node: "Create",
      scopeKey: "/events",
    });

    expect(first.primary?.ownerId).toBe("page-a");

    const cleared = reduceRouteShellSlots(first, {
      type: "clear",
      ownerId: "page-a",
      slot: "primary",
    });

    expect(cleared.primary).toBeNull();

    const reset = reduceRouteShellSlots(first, { type: "reset" });

    expect(reset).toEqual(initial);
  });

  it("ignores stale clears from an unmounted previous owner", () => {
    const first = reduceRouteShellSlots(initial, {
      type: "set",
      ownerId: "page-a",
      slot: "primary",
      node: "old",
      scopeKey: "/events",
    });
    const second = reduceRouteShellSlots(first, {
      type: "set",
      ownerId: "page-b",
      slot: "primary",
      node: "new",
      scopeKey: "/events",
    });
    const staleClear = reduceRouteShellSlots(second, {
      type: "clear",
      ownerId: "page-a",
      slot: "primary",
    });

    expect(staleClear.primary?.node).toBe("new");
  });

  it("ignores stale clears from the same owner registered under a previous route scope", () => {
    const previousScope = reduceRouteShellSlots(initial, {
      type: "set",
      ownerId: "items-new",
      slot: "primary",
      node: "old create",
      scopeKey: "/items",
    });
    const nextScope = reduceRouteShellSlots(previousScope, {
      type: "set",
      ownerId: "items-new",
      slot: "primary",
      node: "new create",
      scopeKey: "/items/item_vip_wristband",
    });
    const staleClear = reduceRouteShellSlots(nextScope, {
      type: "clear",
      ownerId: "items-new",
      slot: "primary",
      scopeKey: "/items",
    });

    expect(staleClear.primary?.node).toBe("new create");
  });

  it("hides slot content from previous route scopes before reset runs", () => {
    const slots = reduceRouteShellSlots(initial, {
      type: "set",
      ownerId: "page-a",
      slot: "primary",
      node: "bulk actions",
      scopeKey: "/events",
    });

    expect(filterRouteShellSlots(slots, "/events").primary?.node).toBe(
      "bulk actions",
    );
    expect(filterRouteShellSlots(slots, "/members").primary).toBeNull();
  });
});

describe("resolveSlotScopeKey", () => {
  it("uses the deepest route id so slots survive optional-param navigation within a route", () => {
    const matches = [
      { routeId: "/_app/$workspaceSlug" },
      {
        routeId:
          "/_app/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}",
      },
    ];

    // Same leaf route, different URLs (list vs an open item) → identical scope,
    // so a topbar slot registered on the list survives opening/closing an item.
    expect(
      resolveSlotScopeKey(matches, "/acme/events/gala/settings/items"),
    ).toBe(
      resolveSlotScopeKey(
        matches,
        "/acme/events/gala/settings/items/item_1/rules",
      ),
    );
    expect(resolveSlotScopeKey(matches, "/ignored-href")).toBe(
      "/_app/$workspaceSlug/events/$eventSlug/settings/items/{-$itemId}/{-$tab}",
    );
  });

  it("changes scope across different routes", () => {
    expect(resolveSlotScopeKey([{ routeId: "/_app/a" }], "/a")).not.toBe(
      resolveSlotScopeKey([{ routeId: "/_app/b" }], "/b"),
    );
  });

  it("falls back to the href when there are no matches", () => {
    expect(resolveSlotScopeKey([], "/fallback")).toBe("/fallback");
  });
});
