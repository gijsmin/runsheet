import type * as React from "react";
import { Skeleton } from "../../components/ui/skeleton";
import { cn } from "../../lib/utils";

/** Generic loading skeleton block for data-table consumers without custom rows. */
export const Loading = ({
  className,
  rows = 6,
  columns = 4,
  ...props
}: React.ComponentProps<"div"> & {
  rows?: number | undefined;
  columns?: number | undefined;
}) => (
  <div
    data-slot="data-table-loading"
    className={cn(
      "overflow-hidden rounded-lg border border-border bg-background",
      className,
    )}
    {...props}
  >
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <div
        key={`row-${rowIndex}`}
        className="grid grid-cols-[repeat(var(--data-table-columns),minmax(0,1fr))] gap-4 border-b border-border-1 px-4 py-3 last:border-b-0"
        style={
          {
            "--data-table-columns": columns,
          } as React.CSSProperties
        }
      >
        {Array.from({ length: columns }).map((__, columnIndex) => (
          <Skeleton
            key={`row-${rowIndex}-column-${columnIndex}`}
            className="h-3 w-full"
          />
        ))}
      </div>
    ))}
  </div>
);
