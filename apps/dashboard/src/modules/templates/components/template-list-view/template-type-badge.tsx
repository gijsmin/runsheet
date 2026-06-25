import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { TEMPLATE_TYPE_UI } from "../../lib/template-type-ui";
import type { TemplateType } from "../types";

/**
 * The v2.5 "item label" pill for a template type — an outlined pill with a
 * leading category dot. Deliberately bespoke (not `StatusBadge`): type is a
 * category, and the design system reserves status tones for lifecycle.
 */
export const TemplateTypeBadge = ({
  type,
  className,
}: {
  type: TemplateType;
  className?: string;
}) => {
  const t = useTranslation();
  const { dotClassName, labelKey } = TEMPLATE_TYPE_UI[type];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-0.5 font-medium text-text-2 text-xs",
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", dotClassName)}
        aria-hidden="true"
      />
      {t(labelKey)}
    </span>
  );
};
