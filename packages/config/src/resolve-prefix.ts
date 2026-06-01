/**
 * Resolves env values for the given declared keys, preferring a prefixed
 * override. For each key `K`: when `prefix` is set and `source[prefix + K]` is a
 * non-empty string it wins; otherwise the unprefixed `source[K]` is used.
 *
 * Only the provided keys are read, so a literal env name that happens to start
 * with the prefix (e.g. a `WORKER_HEALTH_ENABLED` worker key under prefix
 * `WORKER_`) resolves to itself via the unprefixed fallback — there is no
 * collision with the prefix-override mechanism.
 */
export function resolveWithPrefix(
  source: Record<string, string | undefined>,
  keys: readonly string[],
  prefix?: string,
): Record<string, string | undefined> {
  const resolved: Record<string, string | undefined> = {};
  for (const key of keys) {
    const prefixed = prefix ? source[prefix + key] : undefined;
    resolved[key] = prefixed ? prefixed : source[key];
  }
  return resolved;
}
