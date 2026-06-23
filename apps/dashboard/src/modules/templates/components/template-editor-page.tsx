import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import {
  WorkspaceMain,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  DEFAULT_TEMPLATE_STYLE,
  emptyTemplateDocument,
  parseTemplateDocument,
  parseTemplateStyleConfiguration,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import { Link, useBlocker, useNavigate } from "@tanstack/react-router";
import {
  ArchiveIcon,
  ChevronRightIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { canManageTemplates, canViewTemplates } from "@/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useFileUpload } from "@/modules/files/api/use-file-upload";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";
import { useEventTemplatesQuery } from "../api/use-event-templates-query";
import { useTemplateImageUrls } from "../api/use-template-image-urls";
import {
  type CreateTemplateInput,
  type TemplateRecord,
  type UpdateTemplateInput,
  useTemplateMutations,
} from "../api/use-template-mutations";
import { TemplateEditorHeader } from "../editor/components/template-editor-header";
import type { TemplateUploadHandler } from "../editor/core/editor-state";
import { TemplateEditor } from "../editor/core/template-editor";
import { toConditionCustomFields } from "../editor/lib/condition-catalog-data";
import { buildInsertMenuBlocks } from "../editor/registries/template-block-registry";
import {
  buildConditionCatalog,
  type ConditionCatalogData,
} from "../editor/registries/template-condition-catalog";
import { buildVariableScopeGroups } from "../editor/registries/template-variable-catalog";
import { getTemplateEditorMode } from "../lib/template-list-state";
import { TEMPLATE_EDIT_TO, TEMPLATES_INDEX_TO } from "../lib/template-routes";
import { type SaveState, TemplateSaveBar } from "./save-bar";
import { UnsavedTemplateChangesDialog } from "./unsaved-template-changes-dialog";

type GqlTemplateType = TemplateRecord["type"];

const GQL_TO_TYPE: Record<string, TemplateType> = {
  BRIEFING_PAGE: "briefing_page",
  ORDER_PAGE: "order_page",
  ATTENDEE_EMAIL: "attendee_email",
  ORDER_EMAIL: "order_email",
};

const TYPE_TO_GQL: Record<TemplateType, GqlTemplateType> = {
  briefing_page: "BRIEFING_PAGE",
  order_page: "ORDER_PAGE",
  attendee_email: "ATTENDEE_EMAIL",
  order_email: "ORDER_EMAIL",
};

/** Display label for an item-category enum value (e.g. `ACCESS` → "Access"). */
const humanizeCategory = (value: string): string =>
  value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

/** Compact "Templates › name" breadcrumb that navigates client-side (so the
 *  unsaved-changes blocker can intercept) instead of the router-free pane crumbs. */
const EditorBreadcrumb = ({
  workspaceSlug,
  eventSlug,
  current,
}: {
  workspaceSlug: string;
  eventSlug: string;
  current: string;
}) => {
  const t = useTranslation();
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Link
        to={TEMPLATES_INDEX_TO}
        params={{ workspaceSlug, eventSlug }}
        className="shrink-0 font-normal text-muted-foreground text-sm hover:text-foreground"
      >
        {t("templates.title")}
      </Link>
      <ChevronRightIcon
        className="size-3.5 shrink-0 text-text-4"
        aria-hidden="true"
      />
      <span className="min-w-0 truncate font-medium text-sm text-foreground">
        {current}
      </span>
    </span>
  );
};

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

type FormProps = {
  template: TemplateRecord | null;
  canManage: boolean;
  workspaceSlug: string;
  eventSlug: string;
  eventId: string;
  uploadHandler: TemplateUploadHandler;
  onCreate: (input: CreateTemplateInput) => Promise<{ id: string } | null>;
  onUpdate: (
    templateId: string,
    input: UpdateTemplateInput,
  ) => Promise<unknown>;
  onCancel: () => void;
  onArchive: (templateId: string) => void;
  onRestore: (templateId: string) => void;
  onDirtyChange: (dirty: boolean) => void;
};

const TemplateEditorForm = ({
  template,
  canManage,
  workspaceSlug,
  eventSlug,
  eventId,
  uploadHandler,
  onCreate,
  onUpdate,
  onCancel,
  onArchive,
  onRestore,
  onDirtyChange,
}: FormProps) => {
  const t = useTranslation();
  const [name, setName] = useState(template?.name ?? "");
  const [description, setDescription] = useState(template?.description ?? "");
  const [type, setType] = useState<GqlTemplateType>(
    template?.type ?? "BRIEFING_PAGE",
  );
  const [content, setContent] = useState<TemplateDocument>(() =>
    template
      ? parseTemplateDocument(template.content)
      : emptyTemplateDocument(),
  );
  const [style, setStyle] = useState<TemplateStyleConfiguration>(() =>
    template
      ? parseTemplateStyleConfiguration(template.styleConfiguration)
      : DEFAULT_TEMPLATE_STYLE,
  );
  const resolveImageUrl = useTemplateImageUrls(content);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);

  const lowerType = GQL_TO_TYPE[type] ?? "briefing_page";
  const referenced = template?.referencedByCount ?? 0;
  const typeLocked = referenced > 0;
  const readOnly = !canManage;

  const variableCatalog = useMemo(
    () => buildVariableScopeGroups(lowerType, t),
    [lowerType, t],
  );
  const blockRegistry = useMemo(
    () => buildInsertMenuBlocks(lowerType, t),
    [lowerType, t],
  );

  // Event metadata for the visibility-rule builder (items, categories,
  // guestlists, and the guestlists' active custom fields). Read-only viewers
  // still need it to label existing rules.
  const [{ data: itemsData }] = useEventItemsQuery({
    workspaceSlug,
    eventSlug,
    eventId,
  });
  const conditionData = useMemo<ConditionCatalogData>(() => {
    const items = itemsData?.eventBySlug?.items ?? [];
    const categories = [...new Set(items.map((item) => item.category))];
    return {
      items: items.map((item) => ({ id: item.id, name: item.name })),
      itemCategories: categories.map((value) => ({
        value,
        label: humanizeCategory(value),
      })),
      guestlists: (itemsData?.guestlists ?? []).map((list) => ({
        id: list.id,
        name: list.name,
      })),
      customFields: toConditionCustomFields(itemsData?.guestlists ?? []),
    };
  }, [itemsData]);
  const conditionCatalog = useMemo(
    () => buildConditionCatalog(lowerType, conditionData, t),
    [lowerType, conditionData, t],
  );

  const markDirty = () => {
    setSaveState("dirty");
    onDirtyChange(true);
  };

  const save = async () => {
    if (!canManage) return;
    setSaveState("saving");
    setError(null);
    try {
      if (template) {
        await onUpdate(template.id, {
          name,
          type,
          description: description.trim() ? description : null,
          content,
          styleConfiguration: style,
        });
        setSaveState("saved");
        onDirtyChange(false);
      } else {
        // `onCreate` clears dirty synchronously right before it navigates to the
        // edit route, so the blocker stays armed for the whole in-flight create
        // (navigating away mid-request is still guarded) and only stands down for
        // that one programmatic hop.
        const created = await onCreate({
          name,
          type,
          description: description.trim() ? description : null,
          content,
          styleConfiguration: style,
        });
        if (created) {
          setSaveState("saved");
        } else {
          setSaveState("error");
          setError(t("templates.save.error"));
        }
      }
    } catch (saveError) {
      setSaveState("error");
      setError(
        saveError instanceof Error
          ? saveError.message
          : t("templates.save.error"),
      );
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <WorkspacePaneTopbar
        showSidebarTrigger
        sidebarTriggerLabel={t("shell.topbar.openSidebar")}
        title={
          <EditorBreadcrumb
            workspaceSlug={workspaceSlug}
            eventSlug={eventSlug}
            current={
              template
                ? name.trim() || t("templates.detail.titleFallback")
                : t("templates.detail.newTitle")
            }
          />
        }
        action={
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant={panelOpen ? "secondary" : "ghost"}
              aria-pressed={panelOpen}
              onClick={() => setPanelOpen((open) => !open)}
              className="hidden md:inline-flex"
            >
              <SlidersHorizontalIcon
                className="size-4"
                data-icon="inline-start"
              />
              {t("templates.actions.properties")}
            </Button>
            {template && canManage ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t(
                        template.status === "ARCHIVED"
                          ? "templates.actions.restore"
                          : "templates.actions.archive",
                      )}
                    />
                  }
                >
                  <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  {template.status === "ARCHIVED" ? (
                    <DropdownMenuItem onClick={() => onRestore(template.id)}>
                      <RotateCcwIcon aria-hidden="true" />
                      {t("templates.actions.restore")}
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onArchive(template.id)}
                    >
                      <ArchiveIcon aria-hidden="true" />
                      {t("templates.actions.archive")}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        }
      />
      <div className="min-h-0 flex-1">
        <TemplateEditor
          templateType={lowerType}
          content={content}
          variableCatalog={variableCatalog}
          blockRegistry={blockRegistry}
          conditionCatalog={conditionCatalog}
          styleConfiguration={style}
          readOnly={readOnly}
          uploadHandler={uploadHandler}
          resolveImageUrl={resolveImageUrl}
          placeholder={t("templates.editor.canvas.placeholder")}
          typeValue={lowerType}
          typeLocked={typeLocked}
          onTypeChange={(next) => {
            setType(TYPE_TO_GQL[next]);
            markDirty();
          }}
          onChange={(next) => {
            setContent(next);
            markDirty();
          }}
          onStyleChange={(next) => {
            setStyle(next);
            markDirty();
          }}
          panelOpen={panelOpen}
          onPanelOpenChange={setPanelOpen}
          header={
            <TemplateEditorHeader
              isNew={template === null}
              readOnly={readOnly}
              name={name}
              description={description}
              type={lowerType}
              status={
                template
                  ? template.status === "ARCHIVED"
                    ? "archived"
                    : "active"
                  : null
              }
              referencedCount={referenced}
              typeLocked={typeLocked}
              onNameChange={(next) => {
                setName(next);
                markDirty();
              }}
              onDescriptionChange={(next) => {
                setDescription(next);
                markDirty();
              }}
            />
          }
          banner={
            error ? (
              <div className="border-border-1 border-b bg-surface px-4 py-2 md:px-6">
                <AlertMessage tone="error" size="sm">
                  {error}
                </AlertMessage>
              </div>
            ) : null
          }
          footer={
            canManage ? (
              <TemplateSaveBar
                state={saveState}
                canSave={name.trim().length > 0}
                onCancel={onCancel}
                onSave={() => void save()}
              />
            ) : null
          }
        />
      </div>
    </div>
  );
};

export const TemplateEditorPage = ({ templateId }: { templateId?: string }) => {
  const t = useTranslation();
  const { event: shellEvent, workspaceSlug, isArchived } = useActiveEvent();
  const permissions = shellEvent.permissions;
  const navigate = useNavigate();

  const canView = canViewTemplates(permissions);
  const canManage = canManageTemplates(permissions) && !isArchived;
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

  // `dirty` state drives the beforeunload listener (needs a re-render to attach);
  // the ref is read synchronously by the blocker so a save-then-navigate hop sees
  // the cleared value immediately rather than the stale render value.
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const setDirtyBoth = useCallback((next: boolean) => {
    dirtyRef.current = next;
    setDirty(next);
  }, []);

  const blocker = useBlocker({
    shouldBlockFn: () => dirtyRef.current,
    enableBeforeUnload: dirty,
    withResolver: true,
  });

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
      setDirtyBoth(false);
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
    [mutations, navigate, setDirtyBoth, shellEvent.slug, workspaceSlug],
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
      <WorkspaceRoot>
        <WorkspaceMain className="flex-1">
          <TemplateEditorForm
            key={editorTemplate?.id ?? "new"}
            template={editorTemplate}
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
            onDirtyChange={setDirtyBoth}
          />
        </WorkspaceMain>
      </WorkspaceRoot>
      <UnsavedTemplateChangesDialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (!open) blocker.reset?.();
        }}
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  );
};
