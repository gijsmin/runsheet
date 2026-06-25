import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { Link2Icon } from "lucide-react";
import type { UsedByDescriptor } from "../../lib/template-used-by";

/**
 * Renders a template's "Used by" descriptor: a linked connection (named in
 * fixtures, count from live data) or muted "Not connected". The row itself is
 * the click target, so the connection is rendered as text, not a nested link.
 */
export const TemplateUsedByCell = ({
  usedBy,
  className,
}: {
  usedBy: UsedByDescriptor;
  className?: string;
}) => {
  const t = useTranslation();

  if (usedBy.kind === "none") {
    return (
      <span className={cn("text-text-3 text-xs", className)}>
        {t("templates.usedBy.notConnected")}
      </span>
    );
  }

  const label =
    usedBy.kind === "named"
      ? usedBy.label
      : t("templates.usedBy.connectedCount", { count: usedBy.count });

  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 text-text-2 text-xs",
        className,
      )}
    >
      <Link2Icon className="size-3.5 shrink-0 text-text-3" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
};
