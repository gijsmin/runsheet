import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import type * as React from "react";
import { cn } from "../../lib/utils";
import type { DataTableVariant } from "../lib/types";
import {
  DataTableRootContext,
  useOptionalDataTableInstanceContext,
} from "./data-table-context";
import type { SortState } from "./data-table-helpers";
import { GeneratedTable } from "./generated-table";

export {
  useDataTableInstanceContext,
  useDataTableRootContext,
  useOptionalDataTableInstanceContext,
  useOptionalDataTableRootContext,
} from "./data-table-context";
export { Skeleton } from "./data-table-skeleton";

type Density = "default" | "compact";

type DataTableElementProps = React.HTMLAttributes<HTMLElement> & {
  as?: React.ElementType | undefined;
};

/** Root layout wrapper for card-table rendering primitives. */
export const Root = ({
  className,
  density = "default",
  instance,
  variant = "card",
  ...props
}: React.ComponentProps<"div"> & {
  density?: Density | undefined;
  variant?: DataTableVariant | undefined;
  instance?: unknown;
}) => {
  const root = (
    <div
      data-slot="data-table-root"
      data-density={density}
      className={cn("flex min-w-0 flex-col gap-4", className)}
      {...props}
    />
  );

  return instance ? (
    <DataTableRootContext value={{ instance, variant }}>
      {root}
    </DataTableRootContext>
  ) : (
    root
  );
};

/** Body slot that hosts table, empty, and error rendering primitives. */
export const Body = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="data-table-body"
    className={cn("min-w-0", className)}
    {...props}
  />
);

/** Scrollable content region for a table body. */
export const Content = Body;

/** Native or generated table renderer for flat card-table layouts. */
export const Table = ({
  children,
  className,
  ...props
}: React.ComponentProps<"table">) => {
  const instance = useOptionalDataTableInstanceContext();
  if (!children && instance) {
    return <GeneratedTable instance={instance} className={className} />;
  }

  return (
    <div
      data-slot="data-table-scroll"
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="data-table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      >
        {children}
      </table>
    </div>
  );
};

/** Header section for custom native table layouts. */
export const Header = ({
  className,
  ...props
}: React.ComponentProps<"thead">) => (
  <thead
    data-slot="data-table-header"
    className={cn("[&_tr]:border-b", className)}
    {...props}
  />
);

/** Row primitive usable as a table row or custom list row. */
export const Row = ({ as, className, ...props }: DataTableElementProps) => {
  const Component = as ?? "tr";

  return (
    <Component
      data-slot="data-table-row"
      className={cn(
        "border-b border-border-1 transition-colors hover:bg-hover",
        className,
      )}
      {...props}
    />
  );
};

/** Cell primitive usable as a table cell or custom list cell. */
export const Cell = ({ as, className, ...props }: DataTableElementProps) => {
  const Component = as ?? "td";

  return (
    <Component
      data-slot="data-table-cell"
      className={cn("p-2 align-middle whitespace-nowrap", className)}
      {...props}
    />
  );
};

/** Header cell that only renders sort affordances; callers own state changes. */
export const HeaderCell = ({
  children,
  className,
  sortable = false,
  sorted = false,
  onSort,
  ...props
}: React.ComponentProps<"th"> & {
  sortable?: boolean | undefined;
  sorted?: SortState | undefined;
  onSort?: (() => void) | undefined;
}) => {
  const Icon = sorted === "asc" ? ArrowUpIcon : ArrowDownIcon;

  return (
    <th
      data-slot="data-table-header-cell"
      aria-sort={
        sorted === "asc"
          ? "ascending"
          : sorted === "desc"
            ? "descending"
            : undefined
      }
      className={cn(
        "h-9 px-2 text-left align-middle font-medium whitespace-nowrap uppercase text-text-3",
        className,
      )}
      {...props}
    >
      {sortable ? (
        <button
          type="button"
          className="inline-flex items-center gap-1 text-left uppercase hover:text-foreground"
          onClick={onSort}
        >
          <span>{children}</span>
          {sorted ? <Icon data-icon="inline-end" aria-hidden="true" /> : null}
        </button>
      ) : (
        children
      )}
    </th>
  );
};

/** Footer slot for pagination, load-more, or count summaries. */
export const Footer = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="data-table-footer"
    className={cn("text-sm text-text-3", className)}
    {...props}
  />
);
