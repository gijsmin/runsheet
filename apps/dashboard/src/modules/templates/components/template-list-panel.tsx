import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon } from "lucide-react";
import { WorkspaceListSearchAndTabs } from "@/components/layout/workspace-list-search-and-tabs";
import type { TemplateRecord } from "../api/use-template-mutations";
import { TEMPLATE_FILTER_VALUES, type TemplateFilter } from "./types";

export const TemplateListPanel = ({
  templates,
  filteredTemplates,
  activeTemplateId,
  fetching,
  hasError,
  search,
  filter,
  canCreate,
  onSearchChange,
  onFilterChange,
  onSelect,
  onCreate,
}: {
  templates: readonly TemplateRecord[];
  filteredTemplates: readonly TemplateRecord[];
  activeTemplateId: string | null;
  fetching: boolean;
  hasError: boolean;
  search: string;
  filter: TemplateFilter;
  canCreate: boolean;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: TemplateFilter) => void;
  onSelect: (templateId: string) => void;
  onCreate: () => void;
}) => {
  const t = useTranslation();
  const showLoading = fetching && templates.length === 0;

  return (
    <>
      <WorkspaceListSearchAndTabs
        search={search}
        filter={filter}
        filterValues={TEMPLATE_FILTER_VALUES}
        searchPlaceholder={t("templates.list.searchPlaceholder")}
        filterAriaLabel={t("templates.filters.label")}
        getFilterLabel={(value) =>
          t(`templates.filters.${value}` as TranslationKey)
        }
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
      />
      <WorkspacePaneBody>
        {showLoading ? (
          <div className="flex flex-col gap-2 p-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : hasError ? (
          <AlertMessage tone="error" className="m-4">
            {t("templates.list.error")}
          </AlertMessage>
        ) : filteredTemplates.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-8 text-center">
            <p className="font-medium text-sm text-text-1">
              {templates.length === 0
                ? t("templates.list.emptyTitle")
                : t("templates.list.noResultsTitle")}
            </p>
            <p className="text-text-3 text-xs">
              {templates.length === 0
                ? t("templates.list.emptyDescription")
                : t("templates.list.noResultsDescription")}
            </p>
            {templates.length === 0 && canCreate ? (
              <Button
                type="button"
                size="sm"
                className="mt-2"
                onClick={onCreate}
              >
                <PlusIcon className="size-4" data-icon="inline-start" />
                {t("templates.actions.newTemplate")}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col">
            {filteredTemplates.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => onSelect(template.id)}
                className={cn(
                  "flex flex-col gap-1 border-border-1 border-b px-4 py-3 text-left hover:bg-hover",
                  template.id === activeTemplateId && "bg-brand-soft",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-sm text-text-1">
                    {template.name}
                  </span>
                  <StatusBadge
                    tone={
                      template.status === "ARCHIVED" ? "neutral" : "success"
                    }
                    label={t(
                      `templates.filters.${
                        template.status === "ARCHIVED" ? "archived" : "active"
                      }` as TranslationKey,
                    )}
                  />
                </div>
                <div className="flex items-center gap-2 text-text-3 text-xs">
                  <span className="rounded bg-surface-2 px-1.5 py-0.5">
                    {t(
                      `templates.types.${template.type.toLowerCase()}` as TranslationKey,
                    )}
                  </span>
                  {template.referencedByCount > 0 ? (
                    <span>
                      {t("templates.banners.referenced", {
                        count: template.referencedByCount,
                      })}
                    </span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        )}
      </WorkspacePaneBody>
    </>
  );
};
