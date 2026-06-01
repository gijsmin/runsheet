import { cn } from "@runsheet/ui/lib/utils";
import { Link, type LinkProps } from "@tanstack/react-router";

type DrawerTabLinkVariant = "link" | "tab";

type DrawerTabLinkProps = LinkProps & {
  active: boolean;
  variant?: DrawerTabLinkVariant | undefined;
  className?: string | undefined;
};

const baseByVariant: Record<DrawerTabLinkVariant, string> = {
  link: "-mb-px border-transparent border-b-2 px-0 py-3 text-xs font-medium text-text-3",
  tab: "relative inline-flex py-3 text-xs font-medium text-text-2 hover:text-foreground",
};

const activeByVariant: Record<DrawerTabLinkVariant, string> = {
  link: "border-brand text-foreground",
  tab: "text-foreground after:absolute after:right-0 after:bottom-[-1px] after:left-0 after:h-0.5 after:rounded-t after:bg-brand after:content-['']",
};

/**
 * Styled TanStack Link for drawer tab strips. Two variants:
 * - "link" (default): current-page tab strip. Uses `aria-current="page"`.
 *   Pairs with a `border-b` on the strip parent so the active tab's
 *   `border-b-2 border-brand` aligns visually.
 * - "tab": ARIA tablist tab. Uses `role="tab"` + `aria-selected`.
 *   Pairs with a `role="tablist"` parent. Active state drawn via an
 *   `::after` pseudo-element.
 *
 * Both variants accept any TanStack Link props (`to`, `params`, `search`, …).
 */
export const DrawerTabLink = ({
  active,
  variant = "link",
  className,
  ...linkProps
}: DrawerTabLinkProps) => (
  <Link
    {...linkProps}
    role={variant === "tab" ? "tab" : undefined}
    aria-selected={variant === "tab" ? active : undefined}
    aria-current={variant === "link" && active ? "page" : undefined}
    className={cn(
      baseByVariant[variant],
      active && activeByVariant[variant],
      className,
    )}
  />
);
