import { DataTable } from "@runsheet/ui/data-table";

type DataTableCountFooterProps = {
  summary: string;
  className?: string | undefined;
  hasMore?: boolean | undefined;
  isLoadingMore?: boolean | undefined;
  loadMoreLabel?: string | undefined;
  loadingLabel?: string | undefined;
  onLoadMore?: (() => Promise<void>) | (() => void) | undefined;
};

/** Renders a data-table footer with summary copy and optional load-more action. */
export const DataTableCountFooter = ({
  summary,
  className,
  hasMore = false,
  isLoadingMore = false,
  loadMoreLabel,
  loadingLabel,
  onLoadMore,
}: DataTableCountFooterProps) => (
  <DataTable.Footer className={className}>
    <span>{summary}</span>
    {onLoadMore ? (
      <DataTable.LoadMore
        hasMore={hasMore}
        isLoading={isLoadingMore}
        onLoadMore={onLoadMore}
        label={loadMoreLabel ?? summary}
        loadingLabel={loadingLabel ?? summary}
      />
    ) : null}
  </DataTable.Footer>
);
