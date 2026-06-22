import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { useNavigate, useParams } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import { useDeferredDirtyAction } from "@/lib/deferred-dirty-action";
import { canManageTemplates, canViewTemplates } from "@/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useFileUpload } from "@/modules/files/api/use-file-upload";
import { useEventTemplatesQuery } from "../api/use-event-templates-query";
import {
  type CreateTemplateInput,
  type UpdateTemplateInput,
  useTemplateMutations,
} from "../api/use-template-mutations";
import type { TemplateUploadHandler } from "../editor/core/editor-state";
import {
  filterTemplates,
  getTemplateDetailMode,
  templateActionWouldDiscard,
} from "../lib/template-list-state";
import {
  parseTemplateRouteState,
  TEMPLATE_LIST_ROUTE_PATH,
  TEMPLATE_NEW_RESERVED_ID,
} from "../lib/template-route-state";
import { TemplateDetail } from "./template-detail";
import { TemplateListPanel } from "./template-list-panel";
import type { PendingTemplateAction, TemplateFilter } from "./types";
import { UnsavedTemplateChangesDialog } from "./unsaved-template-changes-dialog";

export const TemplateListPage = () => {
  const t = useTranslation();
  const { event: shellEvent, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = shellEvent.permissions;
  const params = useParams({ strict: false }) as {
    templateId?: string;
    tab?: string;
  };
  const navigate = useNavigate();
  const routeState = parseTemplateRouteState({ templateId: params.templateId });

  const [filter, setFilter] = useState<TemplateFilter>("active");
  const [search, setSearch] = useState("");
  const [detailsDirty, setDetailsDirty] = useState(false);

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

  const selectedTemplate =
    routeState.kind === "edit"
      ? (allTemplates.find((tpl) => tpl.id === routeState.templateId) ?? null)
      : null;
  const activeTemplateId =
    routeState.kind === "edit" ? routeState.templateId : null;

  const mutations = useTemplateMutations({
    eventId: shellEvent.id,
    workspaceSlug,
    eventSlug: shellEvent.slug,
    templatesFilter: { includeArchived: true },
  });

  const { uploadFile } = useFileUpload();
  const uploadHandler: TemplateUploadHandler = useCallback(
    async (file) =>
      (
        await uploadFile({
          kind: "TEMPLATE_MEDIA",
          eventId: shellEvent.id,
          file,
        })
      )?.id,
    [uploadFile, shellEvent.id],
  );

  const goTemplates = useCallback(
    (templateId?: string) => {
      void navigate({
        to: TEMPLATE_LIST_ROUTE_PATH,
        params: {
          workspaceSlug,
          eventSlug: shellEvent.slug,
          templateId,
          tab: undefined,
        },
      });
    },
    [navigate, shellEvent.slug, workspaceSlug],
  );

  const runTemplateAction = useCallback(
    async (action: PendingTemplateAction) => {
      switch (action.kind) {
        case "select":
          goTemplates(action.templateId);
          return;
        case "create":
          goTemplates(TEMPLATE_NEW_RESERVED_ID);
          return;
        case "close":
          goTemplates();
          return;
        case "archive":
          await mutations.archiveTemplate(action.templateId);
          return;
        case "restore":
          await mutations.restoreTemplate(action.templateId);
          return;
      }
    },
    [goTemplates, mutations],
  );

  const discardAction = useDeferredDirtyAction({
    runAction: runTemplateAction,
    shouldDefer: (action) =>
      templateActionWouldDiscard({ dirty: detailsDirty, routeState, action }),
    shouldIgnore: (action) =>
      action.kind === "select" &&
      routeState.kind === "edit" &&
      action.templateId === routeState.templateId,
  });

  const detailMode = getTemplateDetailMode({
    routeState,
    selectedTemplate,
    fetching,
    templateCount: allTemplates.length,
  });

  const onCreate = useCallback(
    async (input: CreateTemplateInput) => {
      const created = await mutations.createTemplate(input);
      if (created) {
        setDetailsDirty(false);
        goTemplates(created.id);
        return { id: created.id };
      }
      return null;
    },
    [goTemplates, mutations],
  );

  const onUpdate = useCallback(
    (templateId: string, input: UpdateTemplateInput) =>
      mutations.updateTemplate(templateId, input),
    [mutations],
  );

  const mainTopbar = (
    <WorkspacePaneTopbar
      showSidebarTrigger
      sidebarTriggerLabel={t("shell.topbar.openSidebar")}
      breadcrumbs={[{ label: t("templates.title") }]}
      action={
        allTemplates.length > 0 ? (
          <Button
            type="button"
            size="sm"
            disabled={!canManage}
            onClick={() => discardAction.requestAction({ kind: "create" })}
          >
            <PlusIcon className="size-4" data-icon="inline-start" />
            {t("templates.actions.newTemplate")}
          </Button>
        ) : null
      }
    />
  );

  if (!canView) {
    return (
      <div className="flex h-full flex-col">
        {mainTopbar}
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
          <p className="font-medium text-sm text-text-1">
            {t("templates.accessLimited.title")}
          </p>
          <p className="text-text-3 text-xs">
            {t("templates.accessLimited.description")}
          </p>
        </div>
      </div>
    );
  }

  const detailActive = detailMode.kind !== "empty";

  return (
    <>
      <WorkspaceDetailLayout
        mainPane={
          <>
            {mainTopbar}
            <TemplateListPanel
              templates={allTemplates}
              filteredTemplates={filteredTemplates}
              activeTemplateId={activeTemplateId}
              fetching={fetching || mutations.fetching}
              hasError={error !== undefined}
              search={search}
              filter={filter}
              canCreate={canManage}
              onSearchChange={setSearch}
              onFilterChange={setFilter}
              onSelect={(templateId) =>
                discardAction.requestAction({ kind: "select", templateId })
              }
              onCreate={() => discardAction.requestAction({ kind: "create" })}
            />
          </>
        }
        detailPane={
          <TemplateDetail
            mode={detailMode}
            canManage={canManage}
            uploadHandler={uploadHandler}
            onCreate={onCreate}
            onUpdate={onUpdate}
            onClose={() => discardAction.requestAction({ kind: "close" })}
            onArchive={(templateId) =>
              discardAction.requestAction({ kind: "archive", templateId })
            }
            onRestore={(templateId) =>
              discardAction.requestAction({ kind: "restore", templateId })
            }
            onDirtyChange={setDetailsDirty}
          />
        }
        detailActive={detailActive}
        sideClassName="w-[36rem] xl:w-[42rem]"
      />
      <UnsavedTemplateChangesDialog
        open={discardAction.pendingActionOpen}
        onOpenChange={discardAction.handlePendingOpenChange}
        onCancel={discardAction.cancelPendingAction}
        onConfirm={discardAction.confirmPendingAction}
      />
    </>
  );
};
