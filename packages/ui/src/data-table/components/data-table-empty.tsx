import type * as React from "react";
import { isValidElement } from "react";
import {
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  Empty as EmptyPrimitive,
  EmptyTitle,
} from "../../components/ui/empty";
import { cn } from "../../lib/utils";
import { useOptionalDataTableInstanceContext } from "./data-table-context";

type EmptyStateContent = {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
};

type EmptyStateProps = React.ComponentProps<"div"> & {
  isFiltered?: boolean | undefined;
  icon?: React.ElementType | React.ReactNode;
  empty: EmptyStateContent;
  filtered?: EmptyStateContent | undefined;
};

/** Empty dataset state that switches copy for active filters. */
export const EmptyState = ({
  className,
  isFiltered = false,
  icon,
  empty,
  filtered,
  ...props
}: EmptyStateProps) => {
  const instance = useOptionalDataTableInstanceContext();
  if (
    instance &&
    (instance.isInitialLoading || instance.error || instance.rows.length > 0)
  ) {
    return null;
  }

  const content = isFiltered && filtered ? filtered : empty;

  return (
    <EmptyPrimitive
      data-slot="data-table-empty"
      className={cn(
        "rounded-lg border border-border bg-background py-12",
        className,
      )}
      {...props}
    >
      <EmptyHeader>
        {icon ? (
          <EmptyMedia variant="icon">{renderIcon(icon)}</EmptyMedia>
        ) : null}
        <EmptyTitle>
          <h2 className="text-base font-semibold">{content.title}</h2>
        </EmptyTitle>
        {content.description ? (
          <EmptyDescription>{content.description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
      {content.actions ? <EmptyContent>{content.actions}</EmptyContent> : null}
    </EmptyPrimitive>
  );
};

const renderIcon = (
  icon: React.ElementType | React.ReactNode,
): React.ReactNode => {
  if (isValidElement(icon)) return icon;
  if (typeof icon === "string" || typeof icon === "number") return icon;
  const Icon = icon as React.ElementType;
  return <Icon aria-hidden="true" />;
};
