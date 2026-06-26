import { useTranslation } from "@runsheet/i18n";
import {
  WorkspaceMain,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { canManageTemplates, canViewTemplates } from "@/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventTemplatesQuery } from "../api/use-event-templates-query";
import { useTemplateMutations } from "../api/use-template-mutations";
import { templateArchiveNeedsImpactWarning } from "../lib/template-archive-impact";
import {
  buildDuplicateInput,
  buildDuplicateName,
} from "../lib/template-duplicate";
import {
  filterTemplates,
  getTemplateStatusCounts,
  getTemplateTypeCounts,
  toTemplateListRow,
} from "../lib/template-list-state";
import {
  TEMPLATE_ASSIGNMENTS_TO,
  TEMPLATE_EDIT_TO,
  TEMPLATE_NEW_TO,
} from "../lib/template-routes";
import { TemplateArchiveImpactDialog } from "./template-archive-impact-dialog";
import { TemplateListView } from "./template-list-view/template-list-view";
import type { TemplateFilter, TemplateType, TemplateTypeFilter } from "./types";

/**
 * Templates list container. Owns fetching, permissions, local filter state, the
 * derivation of presentational rows + facet counts, navigation, and the
 * archive/restore/duplicate mutations. All UI lives in `TemplateListView`.
 */
export const TemplateListPage = () => {
  const t = useTranslation();
  const { event: shellEvent, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = shellEvent.permissions;
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [statusFilter, setStatusFilter] = useState<TemplateFilter>("active");
  const [typeFilter, setTypeFilter] = useState<TemplateTypeFilter>("all");
  const [search, setSearch] = useState("");
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [archiveImpactId, setArchiveImpactId] = useState<string | null>(null);

  const canView = canViewTemplates(permissions);
  // event.templates.manage, independent of archived state: gates the Assignments
  // nav entry (its page query requires manage) on its own, and the mutating
  // template controls together with `!isArchived`.
  const canManageTemplatesPermission = canManageTemplates(permissions);
  const canManage = canManageTemplatesPermission && !isArchived;

  const [{ data, error, fetching }] = useEventTemplatesQuery({
    workspaceSlug,
    eventSlug: shellEvent.slug,
    templatesFilter: { includeArchived: true },
    pause: !canView,
  });

  const mutations = useTemplateMutations({
    eventId: shellEvent.id,
    workspaceSlug,
    eventSlug: shellEvent.slug,
    templatesFilter: { includeArchived: true },
  });

  const allTemplates = useMemo(
    () => data?.eventBySlug?.templates ?? [],
    [data],
  );
  const filtered = useMemo(
    () => filterTemplates(allTemplates, statusFilter, typeFilter, search),
    [allTemplates, statusFilter, typeFilter, search],
  );
  const rows = useMemo(() => filtered.map(toTemplateListRow), [filtered]);
  const statusCounts = useMemo(
    () => getTemplateStatusCounts(allTemplates),
    [allTemplates],
  );
  const typeCounts = useMemo(
    () => getTemplateTypeCounts(allTemplates),
    [allTemplates],
  );
  const connectedCount = useMemo(
    () =>
      allTemplates.filter((template) => template.referencedByCount > 0).length,
    [allTemplates],
  );

  const goEdit = useCallback(
    (templateId: string) =>
      void navigate({
        to: TEMPLATE_EDIT_TO,
        params: { workspaceSlug, eventSlug: shellEvent.slug, templateId },
      }),
    [navigate, shellEvent.slug, workspaceSlug],
  );

  const goCreate = useCallback(
    (type: TemplateType) =>
      void navigate({
        to: TEMPLATE_NEW_TO,
        params: { workspaceSlug, eventSlug: shellEvent.slug },
        search: { type },
      }),
    [navigate, shellEvent.slug, workspaceSlug],
  );

  const goAssignments = useCallback(
    () =>
      void navigate({
        to: TEMPLATE_ASSIGNMENTS_TO,
        params: { workspaceSlug, eventSlug: shellEvent.slug },
      }),
    [navigate, shellEvent.slug, workspaceSlug],
  );

  const clearFilters = useCallback(() => {
    setStatusFilter("active");
    setTypeFilter("all");
    setSearch("");
  }, []);

  // Archiving a briefing template still referenced by guestlist slots first warns
  // about broadened exposure (impact dialog); unreferenced templates archive
  // directly. The dialog confirm runs the same archive mutation.
  const requestArchive = useCallback(
    (templateId: string) => {
      const target = allTemplates.find(
        (template) => template.id === templateId,
      );
      if (
        target &&
        templateArchiveNeedsImpactWarning(target.referencedByCount)
      ) {
        setArchiveImpactId(templateId);
        return;
      }
      void mutations.archiveTemplate(templateId);
    },
    [allTemplates, mutations],
  );

  const archiveImpactTemplate = useMemo(
    () => allTemplates.find((template) => template.id === archiveImpactId),
    [allTemplates, archiveImpactId],
  );

  const confirmArchiveImpact = useCallback(() => {
    if (!archiveImpactId) return;
    void mutations.archiveTemplate(archiveImpactId).finally(() => {
      setArchiveImpactId(null);
    });
  }, [archiveImpactId, mutations]);

  const duplicate = useCallback(
    (templateId: string) => {
      const source = allTemplates.find(
        (template) => template.id === templateId,
      );
      if (!source) return;
      const sameTypeNames = allTemplates
        .filter((template) => template.type === source.type)
        .map((template) => template.name);
      const name = buildDuplicateName(sameTypeNames, source.name);
      void mutations.createTemplate(buildDuplicateInput(source, name));
    },
    [allTemplates, mutations],
  );

  if (!canView) {
    return (
      <WorkspaceRoot>
        <WorkspaceMain className="flex-1">
          <WorkspacePaneTopbar
            showSidebarTrigger
            sidebarTriggerLabel={t("shell.topbar.openSidebar")}
            breadcrumbs={[{ label: t("templates.title") }]}
          />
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
    <>
      <TemplateListView
        rows={rows}
        totalCount={allTemplates.length}
        filteredCount={rows.length}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        search={search}
        statusCounts={statusCounts}
        typeCounts={typeCounts}
        connectedCount={connectedCount}
        fetching={fetching && allTemplates.length === 0}
        hasError={error !== undefined}
        canManage={canManage}
        canOpenAssignments={canManageTemplatesPermission}
        isMobile={isMobile}
        createSheetOpen={createSheetOpen}
        onSearchChange={setSearch}
        onStatusFilterChange={setStatusFilter}
        onTypeFilterChange={setTypeFilter}
        onClearFilters={clearFilters}
        onSelect={goEdit}
        onCreate={goCreate}
        onDuplicate={duplicate}
        onArchive={requestArchive}
        onRestore={(id) => void mutations.restoreTemplate(id)}
        onOpenCreateSheet={() => setCreateSheetOpen(true)}
        onCreateSheetOpenChange={setCreateSheetOpen}
        onOpenAssignments={goAssignments}
      />
      <TemplateArchiveImpactDialog
        open={archiveImpactId !== null}
        referencedByCount={archiveImpactTemplate?.referencedByCount ?? 0}
        confirming={mutations.fetching}
        onConfirm={confirmArchiveImpact}
        onOpenChange={(open) => {
          if (!open) setArchiveImpactId(null);
        }}
      />
    </>
  );
};
