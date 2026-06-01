import type { ComponentProps, ElementType, ReactNode } from "react";
import { isValidElement } from "react";
import { cn } from "../../lib/utils";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../ui/empty";

export type EmptyStateCardProps = Omit<ComponentProps<"div">, "title"> & {
  icon?: ElementType | ReactNode | undefined;
  title: ReactNode;
  description?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  variant?: "panel" | "muted" | "plain" | undefined;
  size?: "compact" | "default" | "spacious" | undefined;
};

/** Generic panel empty state for non-table content areas. */
export const EmptyStateCard = ({
  icon,
  title,
  description,
  actions,
  variant = "panel",
  size = "default",
  className,
  ...props
}: EmptyStateCardProps) => (
  <Empty
    className={cn(
      emptyStateCardVariants[variant],
      emptyStateCardSizes[size],
      className,
    )}
    {...props}
  >
    <EmptyHeader>
      {icon ? <EmptyMedia variant="icon">{renderIcon(icon)}</EmptyMedia> : null}
      <EmptyTitle>
        <h2 className="text-base font-semibold">{title}</h2>
      </EmptyTitle>
      {description ? <EmptyDescription>{description}</EmptyDescription> : null}
    </EmptyHeader>
    {actions ? <EmptyContent>{actions}</EmptyContent> : null}
  </Empty>
);

const emptyStateCardVariants = {
  panel: "rounded-lg border border-border bg-surface",
  muted: "rounded-lg border border-dashed border-border bg-surface-2",
  plain: "border-0 bg-transparent",
} as const;

const emptyStateCardSizes = {
  compact: "p-5",
  default: "p-12",
  spacious: "px-6 py-16",
} as const;

const renderIcon = (icon: ElementType | ReactNode): ReactNode => {
  if (isValidElement(icon)) return icon;
  if (typeof icon === "string" || typeof icon === "number") return icon;
  const Icon = icon as ElementType;
  return <Icon aria-hidden="true" />;
};
