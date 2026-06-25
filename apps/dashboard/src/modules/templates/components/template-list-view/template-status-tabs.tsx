import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { TemplateFilter } from "../types";

const STATUS_SEGMENTS: readonly {
  value: TemplateFilter;
  labelKey: TranslationKey;
}[] = [
  { value: "active", labelKey: "templates.filters.active" },
  { value: "archived", labelKey: "templates.filters.archived" },
];

/**
 * Segmented Active/Archived status switcher — a joined, bordered track with the
 * selected segment filled. Toggle-button semantics (`role="group"` +
 * `aria-pressed`), not tabs, since there are no tabpanels. Counts come from the
 * full list.
 */
export const TemplateStatusTabs = ({
  value,
  counts,
  onChange,
}: {
  value: TemplateFilter;
  counts: Record<TemplateFilter, number>;
  onChange: (value: TemplateFilter) => void;
}) => {
  const t = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("templates.filters.label")}
      className="inline-flex h-8 shrink-0 items-center rounded-md border border-border bg-surface p-0.5"
    >
      {STATUS_SEGMENTS.map((segment) => {
        const active = segment.value === value;
        return (
          <button
            key={segment.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(segment.value)}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded px-2.5 font-medium text-sm transition-colors",
              active
                ? "bg-brand-soft text-brand-soft-fg"
                : "text-text-2 hover:text-foreground",
            )}
          >
            {t(segment.labelKey)}
            <span
              className={cn(
                "text-xs tabular-nums",
                active ? "text-brand-soft-fg" : "text-text-3",
              )}
            >
              {counts[segment.value]}
            </span>
          </button>
        );
      })}
    </div>
  );
};
