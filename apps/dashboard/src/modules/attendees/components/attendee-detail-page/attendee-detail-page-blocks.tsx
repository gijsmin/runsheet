import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import type { DetailField } from "./attendee-detail-view-model";

/**
 * Presentational atoms for the static attendee-detail design page. Colors use
 * existing design-system tokens (the soft/fg lifecycle classes match the
 * mapping in @runsheet/ui StatusBadge); dimensions use the Tailwind v4 numeric
 * spacing scale. Rest-state only — no hover/focus/edit affordances.
 */

/* ------------------------------------------------------------- Block + Surface */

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
        <span className="ml-1.5 font-medium text-text-4 tabular-nums">
          {count}
        </span>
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

export type BlockProps = ComponentProps<"section"> & {
  title: string;
  count?: number | undefined;
  action?: ReactNode | undefined;
  surfaceClassName?: string | undefined;
};

export const Block = ({
  title,
  count,
  action,
  surfaceClassName,
  children,
  ...props
}: BlockProps) => (
  <section {...props}>
    <BlockHeader title={title} count={count} action={action} />
    <Surface className={surfaceClassName}>{children}</Surface>
  </section>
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

/* ------------------------------------------------------------- Property rows */

export const PropRow = ({ field }: { field: DetailField }) => (
  <div className="grid min-h-9 grid-cols-[140px_1fr_20px] items-center gap-2.5 px-3.5 py-0.5 [&+&]:border-border-1 [&+&]:border-t max-lg:grid-cols-[108px_1fr_20px] max-lg:gap-2">
    <span className="text-text-3 text-xs">{field.key}</span>
    <span className="min-w-0 text-foreground">{field.value}</span>
    <span aria-hidden="true" />
  </div>
);
