import type * as React from "react";
import { Button } from "../../components/ui/button";
import { Spinner } from "../../components/ui/spinner";
import { cn } from "../../lib/utils";

/** Stateless load-more footer control for cursor-backed consumers. */
export const LoadMore = ({
  className,
  hasMore,
  isLoading,
  onLoadMore,
  label = "Load more",
  loadingLabel = "Loading...",
  ...props
}: React.ComponentProps<"div"> & {
  hasMore: boolean;
  isLoading?: boolean | undefined;
  onLoadMore: () => void | Promise<void>;
  label?: React.ReactNode;
  loadingLabel?: React.ReactNode;
}) => {
  if (!hasMore) return null;

  return (
    <div
      data-slot="data-table-load-more"
      className={cn("flex justify-center py-4", className)}
      {...props}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isLoading}
        onClick={() => void onLoadMore()}
      >
        {isLoading ? (
          <Spinner data-icon="inline-start" aria-hidden="true" />
        ) : null}
        {isLoading ? loadingLabel : label}
      </Button>
    </div>
  );
};
