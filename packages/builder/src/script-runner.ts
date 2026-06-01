export type ScriptOptions = Record<string, () => Promise<void>>;

const hasFlag = (arg: string): boolean => process.argv.includes(`--${arg}`);

/** Runs selected build steps, or every registered step when no flags are set. */
export const buildScripts = async (options: ScriptOptions): Promise<void> => {
  const hasFlags = Object.keys(options).some((key) => hasFlag(key));

  for (const [key, run] of Object.entries(options)) {
    if (hasFlag(key) || !hasFlags) {
      await run();
    }
  }
};
