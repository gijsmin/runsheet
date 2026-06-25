import { useTranslation } from "@runsheet/i18n";
import { ChevronRightIcon } from "lucide-react";

/**
 * Desktop breadcrumb node for the topbar `title` slot: "Resources › Templates"
 * plus the filtered count. "Resources" is the nav section, not a route, so it is
 * a non-link label.
 */
export const TemplateListBreadcrumb = ({ count }: { count: number }) => {
  const t = useTranslation();
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="truncate text-text-3">
        {t("templates.breadcrumb.resources")}
      </span>
      <ChevronRightIcon
        className="size-3.5 shrink-0 text-text-4"
        aria-hidden="true"
      />
      <span className="truncate font-medium text-text-1">
        {t("templates.title")}
      </span>
      <span className="ml-0.5 rounded bg-surface-3 px-1.5 py-0.5 text-text-2 text-xs tabular-nums">
        {count}
      </span>
    </div>
  );
};
