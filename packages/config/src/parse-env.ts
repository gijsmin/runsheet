import { z } from "@runsheet/validation";
import { ConfigError, type ConfigIssue } from "./errors";
import { resolveWithPrefix } from "./resolve-prefix";

/** A group of env field schemas keyed by env-var name. */
export type ConfigFields = z.ZodRawShape;

/** The parsed/output type for a group of env field schemas. */
export type InferFields<F extends ConfigFields> = z.infer<z.ZodObject<F>>;

/**
 * Prefix-resolves the declared field keys against `source`, parses with Zod, and
 * returns the typed result. On failure throws one {@link ConfigError} aggregating
 * every field issue (key + reason, never the value).
 */
export function parseEnv<F extends ConfigFields>(
  fields: F,
  source: Record<string, string | undefined>,
  prefix?: string,
): InferFields<F> {
  const resolved = resolveWithPrefix(source, Object.keys(fields), prefix);
  const result = z.object(fields).safeParse(resolved);
  if (!result.success) {
    throw new ConfigError(result.error.issues.map(toConfigIssue));
  }
  return result.data;
}

function toConfigIssue(issue: z.core.$ZodIssue): ConfigIssue {
  const key = issue.path?.map(String).join(".");
  return key ? { key, message: issue.message } : { message: issue.message };
}
