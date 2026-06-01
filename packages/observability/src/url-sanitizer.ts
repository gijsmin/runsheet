/** Removes query strings and fragments from a URL-like string before logging/export. */
export const stripUrlQueryAndFragment = (value: string): string => {
  const queryStart = value.indexOf("?");
  const fragmentStart = value.indexOf("#");
  const cutAt = [queryStart, fragmentStart]
    .filter((index) => index >= 0)
    .sort((left, right) => left - right)[0];
  return cutAt === undefined ? value : value.slice(0, cutAt);
};
