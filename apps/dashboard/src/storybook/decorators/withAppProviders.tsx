import type { Decorator, StoryContext } from "@storybook/react-vite";
import { AppStoryProvider } from "@/storybook/decorators/AppStoryProvider";
import type { AppStoryProviderOptions } from "@/storybook/types";

export const withAppProviders =
  (options: AppStoryProviderOptions = {}): Decorator =>
  (Story, context) => {
    const parameters = readAppParameters(context);
    if (!hasProviderOptions(options) && !parameters) return <Story />;
    const providerOptions = parameters
      ? { ...options, ...parameters }
      : options;

    return (
      <AppStoryProvider options={providerOptions}>
        <Story />
      </AppStoryProvider>
    );
  };

const readAppParameters = (
  context: StoryContext,
): AppStoryProviderOptions | null => {
  const value = context.parameters.app;
  return isRecord(value) ? (value as AppStoryProviderOptions) : null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasProviderOptions = (options: AppStoryProviderOptions): boolean =>
  Object.keys(options).length > 0;
