import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { DetailField } from "./attendee-detail-view-model";

export const BlockHeader = ({
  title,
  count,
  action,
}: {
  title: string;
  count?: number | undefined;
  action?: ReactNode | undefined;
}) => (
  <div className="flex items-center gap-2 px-0.5 pb-2">
    <h2 className="font-semibold text-text-2 text-xxs">
      {title}
      {count !== undefined ? (
        <>
          {/* Real space so the accessible name reads "Assigned items 3", not "…items3". */}{" "}
          <span className="font-medium text-text-4 tabular-nums">{count}</span>
        </>
      ) : null}
    </h2>
    {action ? (
      <>
        <div className="flex-1" />
        {action}
      </>
    ) : null}
  </div>
);

export const Surface = ({
  className,
  children,
}: {
  className?: string | undefined;
  children: ReactNode;
}) => (
  <div
    className={cn(
      "overflow-hidden rounded-lg border border-border-1 bg-card",
      className,
    )}
  >
    {children}
  </div>
);

/** Footer link inside a surface ("View all items", "View all remarks"). */
export const SecLink = ({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: (() => void) | undefined;
}) => (
  <Button
    type="button"
    variant="ghost"
    onClick={onClick}
    // Button base is `border border-transparent`, so `border-border-1` colours
    // all four sides — zero the other three to keep only the top divider.
    className="flex h-auto w-full justify-start rounded-none border-border-1 border-x-0 border-b-0 border-t px-3.5 py-2.5 font-medium text-brand-soft-fg text-xxs hover:bg-hover"
  >
    {children}
    <ChevronRightIcon className="size-3 text-text-4" aria-hidden="true" />
  </Button>
);

export const PropRow = ({ field }: { field: DetailField }) => (
  <div className="grid min-h-9 grid-cols-[140px_1fr_20px] items-center gap-2.5 px-3.5 py-0.5 [&+&]:border-border-1 [&+&]:border-t max-lg:grid-cols-[108px_1fr_20px] max-lg:gap-2">
    <span className="text-text-3 text-xs">{field.key}</span>
    <span className="min-w-0 text-foreground">{field.value}</span>
    <span aria-hidden="true" />
  </div>
);
