import type { TranslationKey } from "@runsheet/i18n";
import { useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import type { TemplateStatus } from "../types";

/**
 * Lifecycle metadata for a template status. Per product decision the list
 * implements Active / Archived only (no Draft), so this maps the backend
 * `TemplateStatus` enum directly to a `StatusBadge` tone + label key. If a real
 * draft/published lifecycle field lands later, add the case here.
 */
const TEMPLATE_STATUS_UI: Record<
  TemplateStatus,
  { tone: StatusBadgeTone; labelKey: TranslationKey }
> = {
  ACTIVE: { tone: "success", labelKey: "templates.filters.active" },
  ARCHIVED: { tone: "neutral", labelKey: "templates.filters.archived" },
};

/**
 * Lifecycle badge for a template (Active / Archived). Maps the backend status to
 * a `StatusBadge` tone via the central status map; copy stays caller-resolved.
 */
export const TemplateStatusBadge = ({
  status,
  variant = "soft",
  className,
}: {
  status: TemplateStatus;
  variant?: "soft" | "outline";
  className?: string;
}) => {
  const t = useTranslation();
  const { tone, labelKey } = TEMPLATE_STATUS_UI[status];
  return (
    <StatusBadge
      tone={tone}
      label={t(labelKey)}
      variant={variant}
      className={className}
    />
  );
};
