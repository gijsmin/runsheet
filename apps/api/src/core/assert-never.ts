/** Throws when a supposedly exhaustive branch receives an unhandled value. */
export const assertNever = (value: never, context: string): never => {
  throw new Error(`Unhandled case in ${context}: ${JSON.stringify(value)}`);
};
