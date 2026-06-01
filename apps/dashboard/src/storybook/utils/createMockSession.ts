import {
  createMockUser,
  createMockWorkspace,
  createMockWorkspaceMembership,
} from "@/storybook/mocks/factories";
import type {
  AppBootstrapState,
  AppStoryProviderOptions,
  AuthenticatedAppBootstrap,
  MockUser,
  MockWorkspace,
  MockWorkspaceMembership,
} from "@/storybook/types";

type CreateMockSessionArgs = {
  user?: MockUser | undefined;
  workspace?: MockWorkspace | null | undefined;
  memberships?: MockWorkspaceMembership[] | undefined;
};

const createMockSession = (
  args: CreateMockSessionArgs = {},
): AuthenticatedAppBootstrap => {
  const user = args.user ?? createMockUser();
  const memberships =
    args.memberships ??
    (args.workspace === null
      ? []
      : [
          createMockWorkspaceMembership({
            workspace: {
              id: args.workspace?.id ?? "ws_demo",
              name: args.workspace?.name ?? "Northstar Events",
              slug: args.workspace?.slug ?? "demo",
              deactivatedAt: args.workspace?.deactivatedAt ?? null,
              logo: args.workspace?.logo ?? null,
            },
          }),
        ]);

  return {
    status: "authenticated",
    me: user,
    memberships,
  };
};

export const resolveAppBootstrap = (
  options: AppStoryProviderOptions,
): AppBootstrapState => {
  if (options.appBootstrap) return options.appBootstrap;
  if (options.user === null) return { status: "unauthenticated" };

  const workspace =
    options.workspace === undefined ? createMockWorkspace() : options.workspace;

  return createMockSession({
    user: options.user ?? createMockUser(),
    workspace,
  });
};
