import type { DataTableVariant } from "./types";

export const getGeneratedMobileRowBaseClassName = ({
  variant,
  virtualized,
}: {
  variant: DataTableVariant;
  virtualized: boolean;
}): string =>
  [
    virtualized
      ? "block border-b border-border-1 bg-white px-4 py-5 text-foreground transition-colors hover:bg-hover dark:bg-surface"
      : "block border-b border-border-1 bg-white px-4 py-5 text-foreground transition-colors last:border-b-0 hover:bg-hover dark:bg-surface",
    variant === "full" ? "bg-transparent dark:bg-transparent" : "",
  ]
    .filter(Boolean)
    .join(" ");
