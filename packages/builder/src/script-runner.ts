export type ScriptOptions = Record<string, () => Promise<void>>;

export type BuildScriptsOptions = {
  argv?: readonly string[];
};

const hasFlag = (argv: readonly string[], arg: string): boolean =>
  argv.includes(`--${arg}`);

/** Runs selected build steps, or every registered step when no flags are set. */
export const buildScripts = async (
  options: ScriptOptions,
  runnerOptions: BuildScriptsOptions = {},
): Promise<void> => {
  const argv = runnerOptions.argv ?? process.argv;
  const hasFlags = Object.keys(options).some((key) => hasFlag(argv, key));

  for (const [key, run] of Object.entries(options)) {
    if (hasFlag(argv, key) || !hasFlags) {
      await run();
    }
  }
};
