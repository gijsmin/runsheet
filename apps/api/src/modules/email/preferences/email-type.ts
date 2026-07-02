const STABLE_EMAIL_TYPE_RE =
  /^([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)*)\.v([1-9][0-9]*)$/;

/** Derives the stable preference email type by stripping only the final `.vN` suffix. */
export const parseStableEmailType = (templateKey: string): string => {
  const [, stableType] = STABLE_EMAIL_TYPE_RE.exec(templateKey) ?? [];
  if (!stableType) {
    throw new Error(
      `Invalid email template key: "${templateKey}". Expected a final ".v<number>" suffix.`,
    );
  }
  return stableType;
};
