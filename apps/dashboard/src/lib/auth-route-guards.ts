import { redirect } from "@tanstack/react-router";
import { routes } from "@/lib/routes";
import { pickPostAuthDestination, safeNextPath } from "@/lib/safe-next";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";

type RouteGuardContext = {
  appBootstrap: AppBootstrapState;
};

type RouteGuardLocation = {
  href: string;
  pathname: string;
  search: unknown;
};

export type AuthenticatedAppBootstrapState = Extract<
  AppBootstrapState,
  { status: "authenticated" }
>;

export type AuthenticatedRouteContext = {
  authenticatedApp: AuthenticatedAppBootstrapState;
};

const AUTH_FORM_PATHS = new Set([
  "/forgot-password",
  "/login",
  "/register",
  "/reset-password",
]);

const isInvitePath = (pathname: string): boolean =>
  pathname === "/invite" || pathname.startsWith("/invite/");

/** Returns whether the current path is an auth form, excluding public invite routes. */
export const isAuthFormPath = (pathname: string): boolean =>
  AUTH_FORM_PATHS.has(pathname);

const isProtectedAppPath = (pathname: string): boolean =>
  pathname !== "/" && !isAuthFormPath(pathname) && !isInvitePath(pathname);

/** Redirects authenticated viewers away from auth forms before they render. */
export const redirectAuthenticatedAuthRoute = ({
  context,
  location,
}: {
  context: RouteGuardContext;
  location: RouteGuardLocation;
}): void => {
  if (
    context.appBootstrap.status !== "authenticated" ||
    !isAuthFormPath(location.pathname)
  ) {
    return;
  }

  throw redirect({
    href: pickPostAuthDestination(readNextSearch(location.search)),
    replace: true,
  });
};

/** Redirects unauthenticated viewers away from protected route scopes. */
export const requireAuthenticatedRoute = ({
  context,
  location,
}: {
  context: RouteGuardContext;
  location: RouteGuardLocation;
}): AuthenticatedRouteContext => {
  if (context.appBootstrap.status === "authenticated") {
    if (context.appBootstrap.me.emailVerifiedAt == null) {
      throw redirect({ href: routes.verifyEmailRequired(), replace: true });
    }
    return { authenticatedApp: context.appBootstrap };
  }

  if (
    context.appBootstrap.status === "unauthenticated" &&
    isProtectedAppPath(location.pathname)
  ) {
    throw redirect({
      href: routes.login(safeNextPath(location.href) ?? undefined),
      replace: true,
    });
  }

  throw new Error("Authenticated route matched before bootstrap resolved.");
};

const readNextSearch = (search: unknown): string | null => {
  if (typeof search !== "object" || search === null) return null;
  const next = (search as { next?: unknown }).next;
  return typeof next === "string" ? safeNextPath(next) : null;
};
