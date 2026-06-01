import type { AuthenticatedAppBootstrapState } from "@/lib/auth-route-guards";

export type ShellUser = AuthenticatedAppBootstrapState["me"];
export type ShellMembership =
  AuthenticatedAppBootstrapState["memberships"][number];
