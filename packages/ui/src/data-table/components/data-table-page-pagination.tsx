import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type * as React from "react";
import { Button } from "../../components/ui/button";
import { cn } from "../../lib/utils";

/** Stateless page-number pagination control for page-based consumers. */
export const PagePagination = ({
  className,
  page,
  pageCount,
  onPageChange,
  previousLabel = "Previous",
  nextLabel = "Next",
  ...props
}: React.ComponentProps<"nav"> & {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  previousLabel?: React.ReactNode;
  nextLabel?: React.ReactNode;
}) => {
  if (pageCount <= 1) return null;

  const safePage = Math.min(Math.max(page, 1), pageCount);
  const pages = getVisiblePages(safePage, pageCount);

  return (
    <nav
      data-slot="data-table-page-pagination"
      aria-label="Pagination"
      className={cn("flex items-center justify-end gap-1", className)}
      {...props}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={safePage <= 1}
        onClick={() => onPageChange(safePage - 1)}
      >
        <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
        {previousLabel}
      </Button>
      {pages.map((nextPage) => (
        <Button
          key={nextPage}
          type="button"
          variant={nextPage === safePage ? "secondary" : "ghost"}
          size="sm"
          aria-current={nextPage === safePage ? "page" : undefined}
          onClick={() => onPageChange(nextPage)}
        >
          {nextPage}
        </Button>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={safePage >= pageCount}
        onClick={() => onPageChange(safePage + 1)}
      >
        {nextLabel}
        <ChevronRightIcon data-icon="inline-end" aria-hidden="true" />
      </Button>
    </nav>
  );
};

const getVisiblePages = (page: number, pageCount: number): number[] => {
  const start = Math.max(1, page - 2);
  const end = Math.min(pageCount, start + 4);
  const adjustedStart = Math.max(1, end - 4);

  return Array.from(
    { length: end - adjustedStart + 1 },
    (_, index) => adjustedStart + index,
  );
};
