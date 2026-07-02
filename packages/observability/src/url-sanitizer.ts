/** Removes query strings and fragments from a URL-like string before logging/export. */
export const stripUrlQueryAndFragment = (value: string): string => {
  const cutAt = value.search(/[?#]/);
  return cutAt === -1 ? value : value.slice(0, cutAt);
};
