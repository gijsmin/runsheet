import type { TranslationKey } from "@runsheet/i18n";
import type { StatusBadgeTone } from "@runsheet/ui/components/data-display/status-badge";
import type { TemplateStatus } from "../components/types";

/**
 * Lifecycle metadata for a template status. Per product decision the list
 * implements Active / Archived only (no Draft), so this maps the backend
 * `TemplateStatus` enum directly to a `StatusBadge` tone + label key. If a real
 * draft/published lifecycle field lands later, add the case here.
 */
export type TemplateStatusUi = {
  tone: StatusBadgeTone;
  labelKey: TranslationKey;
};

export const TEMPLATE_STATUS_UI: Record<TemplateStatus, TemplateStatusUi> = {
  ACTIVE: { tone: "success", labelKey: "templates.filters.active" },
  ARCHIVED: { tone: "neutral", labelKey: "templates.filters.archived" },
};
