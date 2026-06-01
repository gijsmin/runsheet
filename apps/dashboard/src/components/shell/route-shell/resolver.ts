import type {
  EventSidebarData,
  ResolvedRouteShell,
  RouteShellConfig,
  RouteShellMatch,
  RouteShellResolver,
  RouteShellResolverContext,
  SidebarResolution,
  SurfaceVariant,
  WorkspaceSection,
} from "@/components/shell/route-shell/types";

/** Product name used as the final fallback for browser and breadcrumb shell state. */
export const APP_TITLE = "Runsheet";
/** Fallback label used while an event route's loader data is missing. */
const EVENT_FALLBACK_TITLE = "Event";
/** Fallback label used while a workspace route's loader data is missing. */
const WORKSPACE_FALLBACK_TITLE = "Workspace";
/** Route breadcrumbs stay compact — only the deepest two crumbs are shown
 *  (e.g. "Settings › Items"); broader context lives in the sidebar. */
export const MAX_ROUTE_SHELL_BREADCRUMBS = 2;

const HIDDEN_ROUTE_SHELL_BREADCRUMB_LABELS = new Set(["workspace"]);

type NamedRouteEntity = {
  id?: string | undefined;
  name?: string | null | undefined;
};

type WorkspaceRouteEntity = NamedRouteEntity & {
  slug?: string | null | undefined;
};

/** Resolves the deepest declared workspace section from active route matches. */
export const resolveWorkspaceSection = (
  matches: readonly RouteShellMatch[],
): WorkspaceSection => {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const section = matches[index]?.staticData.workspaceSection;
    if (section) return section;
  }
  return "unknown";
};

/**
 * Resolves which sidebar the active route renders. The deepest match that declares
 * `routeShell.sidebar` wins. For the event variant, the same match owns the event
 * loader: an unresolved loader yields `pending` (sidebar skeleton), a resolved event
 * yields `ready`, and a resolved-but-null event yields `absent` (not-found-safe —
 * the shell falls back to the workspace sidebar exactly as before).
 */
export const resolveSidebar = (
  matches: readonly RouteShellMatch[],
): SidebarResolution => {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    const variant = match?.staticData.routeShell?.sidebar;
    if (!variant || !match) continue;
    if (variant === "workspace") return { variant: "workspace" };
    if (match.loaderData === undefined || match.loaderData === null) {
      return { variant: "event", state: "pending" };
    }
    const event = readEventSidebarEntity(match.loaderData);
    return event
      ? { variant: "event", state: "ready", event }
      : { variant: "event", state: "absent" };
  }
  return { variant: "workspace" };
};

/**
 * Resolves the deepest declared surface variant from active route matches.
 * Routes that don't declare `routeShell.surface` keep the standard chrome.
 */
export const resolveSurface = (
  matches: readonly RouteShellMatch[],
): SurfaceVariant => {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const surface = matches[index]?.staticData.routeShell?.surface;
    if (surface) return surface;
  }
  return "default";
};

/** Reads the event boundary entity from a shell route's loader data, if present and non-null. */
const readEventSidebarEntity = (
  loaderData: unknown,
): EventSidebarData | null => {
  if (!loaderData || typeof loaderData !== "object") return null;
  const event = Reflect.get(loaderData, "event");
  if (!event || typeof event !== "object") return null;
  return event as EventSidebarData;
};

/** Resolves route shell state from route matches without letting route resolvers crash the shell. */
export const resolveRouteShell = (
  matches: readonly RouteShellMatch[],
): ResolvedRouteShell => {
  const titleResolution = resolveShellResolution(matches, "title");
  const breadcrumbResolution = resolveShellResolution(matches, "breadcrumbs");
  const breadcrumbs = normalizeRouteShellBreadcrumbs(
    breadcrumbResolution?.value ?? [],
  );
  const resolvedBreadcrumbs =
    breadcrumbs && breadcrumbs.length > 0 ? breadcrumbs : undefined;
  const title =
    titleResolution?.value ??
    resolvedBreadcrumbs?.[resolvedBreadcrumbs.length - 1]?.label ??
    APP_TITLE;
  const titleSourceIndex =
    titleResolution?.index ?? breadcrumbResolution?.index ?? -1;
  const documentTitleResolution = resolveShellResolution(
    matches,
    "documentTitle",
  );
  const documentTitle =
    (documentTitleResolution &&
    documentTitleResolution.index >= titleSourceIndex
      ? documentTitleResolution.value
      : undefined) ??
    (title === APP_TITLE ? APP_TITLE : `${title} - ${APP_TITLE}`);

  return {
    actions: resolveShellProperty(matches, "actions") ?? [],
    breadcrumbs: resolvedBreadcrumbs ?? [{ label: title }],
    documentTitle,
    title,
    workspaceSection: resolveWorkspaceSection(matches),
    sidebar: resolveSidebar(matches),
    surface: resolveSurface(matches),
  };
};

const normalizeRouteShellBreadcrumbs = (
  breadcrumbs: readonly ResolvedRouteShell["breadcrumbs"][number][],
): ResolvedRouteShell["breadcrumbs"] =>
  breadcrumbs
    .filter(
      (crumb) =>
        !HIDDEN_ROUTE_SHELL_BREADCRUMB_LABELS.has(
          crumb.label.trim().toLocaleLowerCase(),
        ),
    )
    .slice(-MAX_ROUTE_SHELL_BREADCRUMBS);

/** Reads the active workspace label and slug from route loader data. */
export const readWorkspaceShellData = (
  context: RouteShellResolverContext,
): { name: string; slug: string | null } => {
  const workspace = findLoaderEntity<WorkspaceRouteEntity>(
    context.matches,
    "workspace",
  );
  return {
    name: workspace?.name ?? WORKSPACE_FALLBACK_TITLE,
    slug: workspace?.slug ?? null,
  };
};

/** Reads the active event label from route loader data. */
export const readEventShellData = (
  context: RouteShellResolverContext,
): { name: string } => {
  const event = findLoaderEntity<NamedRouteEntity>(context.matches, "event");
  return { name: event?.name ?? EVENT_FALLBACK_TITLE };
};

const resolveShellProperty = <TKey extends keyof RouteShellConfig>(
  matches: readonly RouteShellMatch[],
  key: TKey,
): ResolveShellProperty<RouteShellConfig[TKey]> | undefined => {
  return resolveShellResolution(matches, key)?.value;
};

const resolveShellResolution = <TKey extends keyof RouteShellConfig>(
  matches: readonly RouteShellMatch[],
  key: TKey,
):
  | {
      index: number;
      value: ResolveShellProperty<RouteShellConfig[TKey]>;
    }
  | undefined => {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const currentMatch = matches[index];
    const resolver = currentMatch?.staticData.routeShell?.[key];
    if (resolver === undefined || !currentMatch) continue;
    try {
      const value =
        typeof resolver === "function"
          ? (resolver({ matches, currentMatch }) as ResolveShellProperty<
              RouteShellConfig[TKey]
            >)
          : (resolver as ResolveShellProperty<RouteShellConfig[TKey]>);
      return { index, value };
    } catch {
      return undefined;
    }
  }
  return undefined;
};

type ResolveShellProperty<TValue> =
  TValue extends RouteShellResolver<infer TResolved> ? TResolved : never;

const findLoaderEntity = <TEntity extends object>(
  matches: readonly RouteShellMatch[],
  key: string,
): TEntity | null => {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const loaderData = matches[index]?.loaderData;
    if (!loaderData || typeof loaderData !== "object") continue;
    const value = Reflect.get(loaderData, key);
    if (value && typeof value === "object") return value as TEntity;
  }
  return null;
};
