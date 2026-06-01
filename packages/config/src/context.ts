import { ConfigError, type ConfigIssue } from "./errors";

export type EnvMode = "development" | "production" | "test";

/**
 * Shared state threaded through each config slice builder: the resolved env mode
 * (with convenience flags) and an issue collector for cross-field / production
 * validation. Collected issues are thrown together by {@link assertNoConfigIssues}.
 */
export type ConfigContext = {
  nodeEnv: EnvMode;
  isProduction: boolean;
  isDevelopment: boolean;
  isTest: boolean;
  /** Records a config problem (key optional); thrown by {@link assertNoConfigIssues}. */
  addIssue: (message: string, key?: string) => void;
  readonly issues: readonly ConfigIssue[];
};

/** Creates a fresh {@link ConfigContext} for the given env mode. */
export function createConfigContext(nodeEnv: EnvMode): ConfigContext {
  const issues: ConfigIssue[] = [];
  return {
    nodeEnv,
    isProduction: nodeEnv === "production",
    isDevelopment: nodeEnv === "development",
    isTest: nodeEnv === "test",
    issues,
    addIssue(message, key) {
      issues.push(key === undefined ? { message } : { key, message });
    },
  };
}

/** Throws a single aggregated {@link ConfigError} if any issues were collected. */
export function assertNoConfigIssues(ctx: ConfigContext): void {
  if (ctx.issues.length > 0) {
    throw new ConfigError([...ctx.issues]);
  }
}
