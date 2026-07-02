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
import type { RouteShellMatch } from "@/components/shell/route-shell/types";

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

  it("resolves a function surface from the match params", () => {
    const surface = (context: {
      currentMatch: RouteShellMatch;
    }): "fullscreen" | "workspace" =>
      (context.currentMatch.params as { detail?: string }).detail
        ? "fullscreen"
        : "workspace";

    expect(
      resolveSurface([
        match({
          id: "example",
          staticData: { routeShell: { surface } },
          params: { detail: "GST-21" },
        }),
      ]),
    ).toBe("fullscreen");
    expect(
      resolveSurface([
        match({
          id: "example",
          staticData: { routeShell: { surface } },
          params: {},
        }),
      ]),
    ).toBe("workspace");
  });
});
