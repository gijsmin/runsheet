import { useTranslation } from "@runsheet/i18n";
import {
  WorkspaceMain,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { canManageTemplates, canViewTemplates } from "@/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventTemplatesQuery } from "../api/use-event-templates-query";
import { filterTemplates } from "../lib/template-list-state";
import { TEMPLATE_EDIT_TO, TEMPLATE_NEW_TO } from "../lib/template-routes";
import { TemplateListPanel } from "./template-list-panel";
import type { TemplateFilter } from "./types";

export const TemplateListPage = () => {
  const t = useTranslation();
  const { event: shellEvent, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = shellEvent.permissions;
  const navigate = useNavigate();

  const [filter, setFilter] = useState<TemplateFilter>("active");
  const [search, setSearch] = useState("");

  const canView = canViewTemplates(permissions);
  const canManage = canManageTemplates(permissions) && !isArchived;

  const [{ data, error, fetching }] = useEventTemplatesQuery({
    workspaceSlug,
    eventSlug: shellEvent.slug,
    templatesFilter: { includeArchived: true },
    pause: !canView,
  });

  const allTemplates = useMemo(
    () => data?.eventBySlug?.templates ?? [],
    [data],
  );
  const filteredTemplates = useMemo(
    () => filterTemplates(allTemplates, filter, search),
    [allTemplates, filter, search],
  );

  const goNew = () =>
    void navigate({
      to: TEMPLATE_NEW_TO,
      params: { workspaceSlug, eventSlug: shellEvent.slug },
    });

  const goEdit = (templateId: string) =>
    void navigate({
      to: TEMPLATE_EDIT_TO,
      params: { workspaceSlug, eventSlug: shellEvent.slug, templateId },
    });

  const topbar = (
    <WorkspacePaneTopbar
      showSidebarTrigger
      sidebarTriggerLabel={t("shell.topbar.openSidebar")}
      breadcrumbs={[{ label: t("templates.title") }]}
      action={
        canManage && allTemplates.length > 0 ? (
          <Button type="button" size="sm" onClick={goNew}>
            <PlusIcon className="size-4" data-icon="inline-start" />
            {t("templates.actions.newTemplate")}
          </Button>
        ) : null
      }
    />
  );

  if (!canView) {
    return (
      <WorkspaceRoot>
        <WorkspaceMain className="flex-1">
          {topbar}
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
            <p className="font-medium text-sm text-text-1">
              {t("templates.accessLimited.title")}
            </p>
            <p className="text-text-3 text-xs">
              {t("templates.accessLimited.description")}
            </p>
          </div>
        </WorkspaceMain>
      </WorkspaceRoot>
    );
  }

  return (
    <WorkspaceRoot>
      <WorkspaceMain className="flex-1">
        {topbar}
        <TemplateListPanel
          templates={allTemplates}
          filteredTemplates={filteredTemplates}
          fetching={fetching}
          hasError={error !== undefined}
          search={search}
          filter={filter}
          canCreate={canManage}
          onSearchChange={setSearch}
          onFilterChange={setFilter}
          onSelect={goEdit}
          onCreate={goNew}
        />
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};
