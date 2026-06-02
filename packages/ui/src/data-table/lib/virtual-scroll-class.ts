export const getVirtualScrollContainerClassName = ({
  hasExternalScrollRef,
}: {
  hasExternalScrollRef: boolean;
}): string => (hasExternalScrollRef ? "" : "max-h-full overflow-auto");
