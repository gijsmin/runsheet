import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { TEMPLATE_STATUS_UI } from "../../lib/template-status-ui";
import type { TemplateStatus } from "../types";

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
