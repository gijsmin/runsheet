/** A single environment configuration problem: an env key name and a reason. */
export type ConfigIssue = {
  key?: string;
  message: string;
};

const formatConfigIssues = (issues: readonly ConfigIssue[]): string => {
  const noun = issues.length === 1 ? "problem" : "problems";
  const lines = issues.map((issue) =>
    issue.key ? `  - ${issue.key}: ${issue.message}` : `  - ${issue.message}`,
  );
  return `Invalid environment configuration (${issues.length} ${noun}):\n${lines.join("\n")}`;
};

/**
 * Aggregated, human-readable environment configuration failure. The message and
 * `issues` carry only env key names and reasons — never env values — so the
 * error is safe to log.
 */
export class ConfigError extends Error {
  readonly issues: ConfigIssue[];

  constructor(issues: ConfigIssue[]) {
    super(formatConfigIssues(issues));
    this.name = "ConfigError";
    this.issues = issues;
  }
}

/**
 * Logs a {@link ConfigError} once and exits the process with code 1; any other
 * error is rethrown unchanged. Pass `logFatal` to route through a structured
 * logger (e.g. observability's pino `logger.fatal`); without it the message is
 * written to stderr.
 */
export function reportConfigError(
  error: unknown,
  logFatal?: (meta: { configIssues: ConfigIssue[] }, message: string) => void,
): never {
  if (!(error instanceof ConfigError)) {
    throw error;
  }
  if (logFatal) {
    logFatal({ configIssues: error.issues }, error.message);
  } else {
    process.stderr.write(`${error.message}\n`);
  }
  process.exit(1);
}
