import { RouterContextProvider } from "@tanstack/react-router";
import { type ReactNode, useMemo } from "react";
import { Toaster } from "sonner";
import { createClient, fetchExchange, Provider as UrqlProvider } from "urql";
import { EventProvider } from "@/modules/events/context/event-context";
import { WorkspaceProvider } from "@/modules/workspaces/context/workspace-context";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockEvent,
  createMockWorkspace,
} from "@/storybook/mocks/factories";
import type { AppStoryProviderOptions } from "@/storybook/types";
import { createMockRouter } from "@/storybook/utils/createMockRouter";
import { resolveAppBootstrap } from "@/storybook/utils/createMockSession";

type AppStoryProviderProps = {
  children: ReactNode;
  options?: AppStoryProviderOptions | undefined;
};

export const AppStoryProvider = ({
  children,
  options = {},
}: AppStoryProviderProps) => {
  const appBootstrap = useMemo(() => resolveAppBootstrap(options), [options]);
  const route = options.route ?? STORYBOOK_ROUTE;
  const client = useMemo(
    () =>
      createClient({
        url: "/graphql",
        requestPolicy: "network-only",
        exchanges: [fetchExchange],
        fetchOptions: {
          credentials: "include",
        },
      }),
    [],
  );
  const router = useMemo(
    () => createMockRouter({ route, appBootstrap }),
    [appBootstrap, route],
  );
  const workspace =
    options.workspace === null
      ? null
      : (options.workspace ??
        createMockWorkspace(
          options.permissions ? { permissions: options.permissions } : {},
        ));
  const event =
    options.event === null
      ? null
      : (options.event ??
        createMockEvent(
          options.permissions ? { permissions: options.permissions } : {},
        ));

  let content = children;
  if (event) {
    content = (
      <EventProvider event={event} workspaceSlug={workspace?.slug ?? "demo"}>
        {content}
      </EventProvider>
    );
  }
  if (workspace) {
    content = (
      <WorkspaceProvider workspace={workspace}>{content}</WorkspaceProvider>
    );
  }

  return (
    <UrqlProvider value={client}>
      <RouterContextProvider router={router} context={{ appBootstrap }}>
        {content}
        <Toaster richColors position="top-right" />
      </RouterContextProvider>
    </UrqlProvider>
  );
};
