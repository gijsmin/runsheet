import type { AppBootstrapState } from "@/modules/auth/api/use-app-bootstrap";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

export type { AppBootstrapState } from "@/modules/auth/api/use-app-bootstrap";

export type AuthenticatedAppBootstrap = Extract<
  AppBootstrapState,
  { status: "authenticated" }
>;

export type MockUser = AuthenticatedAppBootstrap["me"];
export type MockWorkspaceMembership =
  AuthenticatedAppBootstrap["memberships"][number];
export type MockWorkspace = ActiveWorkspace;
export type MockEvent = ActiveEvent;

export type AppStoryProviderOptions = {
  route?: string;
  appBootstrap?: AppBootstrapState;
  user?: MockUser | null;
  workspace?: MockWorkspace | null;
  event?: MockEvent | null;
  permissions?: string[];
};
