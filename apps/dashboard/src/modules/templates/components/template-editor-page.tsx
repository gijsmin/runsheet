import { useTranslation } from "@runsheet/i18n";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import {
  WorkspaceMain,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import { UnsavedChangesDialog } from "@/components/dialogs/unsaved-changes-dialog";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useFileUpload } from "@/modules/files/api/use-file-upload";
import { useEventTemplatesQuery } from "../api/use-event-templates-query";
import {
  type CreateTemplateInput,
  type UpdateTemplateInput,
  useTemplateMutations,
} from "../api/use-template-mutations";
import type { TemplateUploadHandler } from "../editor/core/editor-state";
import { contentTypeForTemplateUpload } from "../editor/lib/template-media-upload";
import { getTemplateEditorMode } from "../lib/template-list-state";
import { TEMPLATE_EDIT_TO, TEMPLATES_INDEX_TO } from "../lib/template-routes";
import { TemplateEditorForm } from "./template-editor-form";
import type { TemplateType } from "./types";
import { useUnsavedChangesBlocker } from "./use-unsaved-changes-blocker";

const EditorMessage = ({
  topbar,
  title,
  description,
}: {
  topbar: React.ReactNode;
  title: string;
  description: string;
}) => (
  <WorkspaceRoot>
    <WorkspaceMain className="flex-1">
      {topbar}
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
        <p className="font-medium text-sm text-text-1">{title}</p>
        <p className="text-text-3 text-xs">{description}</p>
      </div>
    </WorkspaceMain>
  </WorkspaceRoot>
);

/**
 * Route container for the templates detail surface: owns data fetching,
 * permissions, mutations, the media upload handler, the unsaved-changes guard,
 * and the create/update/navigate callbacks. The editable form lives in
 * `TemplateEditorForm`, keyed by template id so it remounts on template switch.
 */
export const TemplateEditorPage = ({
  templateId,
  initialType,
}: {
  templateId?: string;
  initialType?: TemplateType | undefined;
}) => {
  const t = useTranslation();
  const { event: shellEvent, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = shellEvent.permissions;
  const navigate = useNavigate();

  const canView = permissions.includes("event.view");
  const canManage =
    permissions.includes("event.templates.manage") && !isArchived;
  const isNew = templateId === undefined;

  const [{ data, fetching }] = useEventTemplatesQuery({
    workspaceSlug,
    eventSlug: shellEvent.slug,
    templatesFilter: { includeArchived: true },
    pause: !canView || isNew,
  });

  const allTemplates = useMemo(
    () => data?.eventBySlug?.templates ?? [],
    [data],
  );
  const template = isNew
    ? null
    : (allTemplates.find((tpl) => tpl.id === templateId) ?? null);

  const mutations = useTemplateMutations({
    eventId: shellEvent.id,
    workspaceSlug,
    eventSlug: shellEvent.slug,
    templatesFilter: { includeArchived: true },
  });

  const { uploadFile } = useFileUpload();
  const uploadHandler: TemplateUploadHandler = useCallback(
    async (file) => {
      const uploaded = await uploadFile({
        kind: "TEMPLATE_MEDIA",
        eventId: shellEvent.id,
        file,
        contentType: contentTypeForTemplateUpload(file),
      });
      return uploaded
        ? {
            id: uploaded.id,
            name: uploaded.name,
            mimeType: uploaded.mimeType,
            sizeBytes: uploaded.sizeBytes,
            url: uploaded.url ?? undefined,
          }
        : undefined;
    },
    [uploadFile, shellEvent.id],
  );

  const { setDirty, blocker } = useUnsavedChangesBlocker();

  const goList = useCallback(() => {
    void navigate({
      to: TEMPLATES_INDEX_TO,
      params: { workspaceSlug, eventSlug: shellEvent.slug },
    });
  }, [navigate, shellEvent.slug, workspaceSlug]);

  const onCreate = useCallback(
    async (input: CreateTemplateInput) => {
      const created = await mutations.createTemplate(input);
      if (!created) return null;
      // Clear dirty synchronously right before navigating to the edit route, so
      // the blocker stays armed for the whole in-flight create and only stands
      // down for that one programmatic hop.
      setDirty(false);
      void navigate({
        to: TEMPLATE_EDIT_TO,
        params: {
          workspaceSlug,
          eventSlug: shellEvent.slug,
          templateId: created.id,
        },
      });
      return { id: created.id };
    },
    [mutations, navigate, setDirty, shellEvent.slug, workspaceSlug],
  );

  const onUpdate = useCallback(
    (id: string, input: UpdateTemplateInput) =>
      mutations.updateTemplate(id, input),
    [mutations],
  );

  const mode = getTemplateEditorMode({
    isNew,
    template,
    fetching,
    templateCount: allTemplates.length,
  });

  const topbar = (
    <WorkspacePaneTopbar
      showSidebarTrigger
      sidebarTriggerLabel={t("shell.topbar.openSidebar")}
      breadcrumbs={[{ label: t("templates.title") }]}
    />
  );

  if (!canView) {
    return (
      <EditorMessage
        topbar={topbar}
        title={t("templates.accessLimited.title")}
        description={t("templates.accessLimited.description")}
      />
    );
  }

  if (mode.kind === "loading") {
    return (
      <WorkspaceRoot>
        <WorkspaceMain className="flex-1">
          {topbar}
          <div className="flex flex-1 items-center justify-center p-8">
            <PendingState />
          </div>
        </WorkspaceMain>
      </WorkspaceRoot>
    );
  }

  if (mode.kind === "not-found") {
    return (
      <EditorMessage
        topbar={topbar}
        title={t("templates.detail.notFoundTitle")}
        description={t("templates.detail.notFoundDescription")}
      />
    );
  }

  const editorTemplate = mode.kind === "edit" ? mode.template : null;

  return (
    <>
      {/* Flush the editor card against the sidebar (no left gutter) like the
          default dashboard SidebarInset surface (ml-0), so there's no stray
          vertical edge between the sidebar and the editor. Route-scoped: the
          override only applies to this page's WorkspaceRoot. */}
      <WorkspaceRoot className="sm:pl-0 md:pl-0">
        <WorkspaceMain className="flex-1">
          <TemplateEditorForm
            key={editorTemplate?.id ?? "new"}
            template={editorTemplate}
            initialType={initialType}
            canManage={canManage}
            workspaceSlug={workspaceSlug}
            eventSlug={shellEvent.slug}
            eventId={shellEvent.id}
            uploadHandler={uploadHandler}
            onCreate={onCreate}
            onUpdate={onUpdate}
            onCancel={goList}
            onArchive={(id) => void mutations.archiveTemplate(id)}
            onRestore={(id) => void mutations.restoreTemplate(id)}
            onDirtyChange={setDirty}
          />
        </WorkspaceMain>
      </WorkspaceRoot>
      <UnsavedChangesDialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (!open) blocker.reset?.();
        }}
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
        title={t("templates.dialogs.discardTitle")}
        description={t("templates.dialogs.discardDescription")}
        cancelLabel={t("templates.actions.keepEditing")}
        confirmLabel={t("templates.actions.discardChanges")}
      />
    </>
  );
};
