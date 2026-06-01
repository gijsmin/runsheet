/** Join non-empty ids into a single `aria-describedby` value, or return undefined when nothing applies. */
export const composeDescribedBy = (
  ids: ReadonlyArray<string | false | null | undefined>,
): string | undefined => {
  const describedBy = ids.filter(Boolean).join(" ");
  return describedBy.length > 0 ? describedBy : undefined;
};
