import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { SearchIcon } from "lucide-react";

/**
 * Filters-match-none state. Rendered in place of the table while the toolbar
 * stays visible (distinct from the true-empty state).
 */
export const TemplateNoResults = ({
  onClearFilters,
}: {
  onClearFilters: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl bg-surface-3 text-text-2">
        <SearchIcon className="size-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-semibold text-base text-text-1">
        {t("templates.list.noResultsTitle")}
      </h2>
      <p className="mt-2 max-w-sm text-sm text-text-3">
        {t("templates.list.noResultsDescription")}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={onClearFilters}
      >
        {t("templates.list.clearFilters")}
      </Button>
    </div>
  );
};
