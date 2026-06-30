import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import {
  createDefaultDocument,
  DEFAULT_TEMPLATE_STYLE,
  parseTemplateDocument,
  parseTemplateStyleConfiguration,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import { Link } from "@tanstack/react-router";
import {
  ArchiveIcon,
  ChevronRightIcon,
  CloudCheck,
  EyeIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  SendIcon,
  Sun,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useDebouncedCallback } from "@/lib/use-debounced-callback";
import { useEventItemsQuery } from "@/modules/items/api/use-event-items-query";
import { useTemplateImageUrls } from "../api/use-template-image-urls";
import type {
  CreateTemplateInput,
  TemplateRecord,
  UpdateTemplateInput,
} from "../api/use-template-mutations";
import { MobileEditorHeader } from "../editor/components/mobile/mobile-editor-header";
import { MobileSaveBar } from "../editor/components/mobile/mobile-save-bar";
import { TemplateEditorHeader } from "../editor/components/template-editor-header";
import { BlockEditor } from "../editor/core/block-editor";
import type { TemplateUploadHandler } from "../editor/core/editor-state";
import { toConditionCustomFields } from "../editor/lib/condition-catalog-data";
import {
  buildConditionCatalog,
  type ConditionCatalogData,
} from "../editor/registries/template-condition-catalog";
import { buildVariableScopeGroups } from "../editor/registries/template-variable-catalog";
import {
  supportsAttendeeEmailSend,
  supportsAttendeePreview,
} from "../lib/template-preview-support";
import { TEMPLATES_INDEX_TO } from "../lib/template-routes";
import {
  templateSupportsSubject,
  validateTemplateForSave,
} from "../lib/template-save";
import { PreviewAsAttendeeDialog } from "../preview/preview-as-attendee-dialog";
import { SendAttendeeEmailDialog } from "../send/send-attendee-email-dialog";
import { type SaveState, TemplateSaveBar } from "./save-bar";

type GqlTemplateType = TemplateRecord["type"];

const GQL_TO_TYPE: Record<GqlTemplateType, TemplateType> = {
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

/** The high-level areas of the editor that can carry unsaved edits — counted in
 *  the save bar ("2 unsaved changes"). */
type DirtyArea = "content" | "style" | "subject" | "metadata";

/** Up-to-two-letter monogram for the event-header logo tile: first letters of
 *  the first two words, or the first two letters of a single-word name. */
const initialsFromName = (name: string): string | undefined => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return undefined;
  const [first, second] = words;
  const letters =
    words.length === 1
      ? (first ?? "").slice(0, 2)
      : `${first?.[0] ?? ""}${second?.[0] ?? ""}`;
  return letters.toUpperCase() || undefined;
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

/** Compact top-bar save state: "All changes saved" when clean, a dotted status
 *  otherwise. The floating save pill carries the Discard / Save actions. */
const SaveStatusIndicator = ({ state }: { state: SaveState }) => {
  const t = useTranslation();
  if (state === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-text-2 text-xs">
        <span className="size-2 rounded-full bg-status-blue" />
        {t("templates.save.saving")}
      </span>
    );
  }
  if (state === "dirty") {
    return (
      <span className="flex items-center gap-1.5 text-status-yellow-fg text-xs">
        <span className="size-2 rounded-full bg-status-yellow" />
        {t("templates.save.unsaved")}
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="flex items-center gap-1.5 text-status-red text-xs">
        <span className="size-2 rounded-full bg-status-red" />
        {t("templates.save.error")}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-status-green-fg text-xs">
      <CloudCheck className="size-4" aria-hidden="true" />
      {t("templates.save.allSaved")}
    </span>
  );
};

type FormProps = {
  template: TemplateRecord | null;
  /** Preselected type for a new template (from the create menu's `?type=`). */
  initialType?: GqlTemplateType | undefined;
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

/**
 * The template detail editor: owns the editable form state (name, description,
 * type, subject, content, style, panel visibility) and the save lifecycle, and
 * composes the block-card `BlockEditor` (desktop chrome + mobile header/action/
 * save bar). Keyed by template id in the page so a fresh instance mounts when
 * switching templates.
 */
export const TemplateEditorForm = ({
  template,
  initialType,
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
  const [subject, setSubject] = useState(template?.subject ?? "");
  const [type, setType] = useState<GqlTemplateType>(
    template?.type ?? initialType ?? "BRIEFING_PAGE",
  );
  // New templates start from the type's default document (it includes the
  // enforced required blocks), not a blank doc, so they satisfy the backend's
  // definition validation. The chosen type is fixed (the create menu sets it),
  // so the default never needs reseeding.
  const [initialContent] = useState<TemplateDocument>(() =>
    template
      ? parseTemplateDocument(template.content)
      : createDefaultDocument(GQL_TO_TYPE[initialType ?? "BRIEFING_PAGE"]),
  );
  const [style, setStyle] = useState<TemplateStyleConfiguration>(() =>
    template
      ? parseTemplateStyleConfiguration(template.styleConfiguration)
      : DEFAULT_TEMPLATE_STYLE,
  );
  // The live document is NOT mirrored into React per keystroke. `getDocumentRef`
  // holds a lazy getter (re-set on every change) so `save` can pull the current
  // document; `mediaDoc` is refreshed on a debounce solely to resolve image
  // previews. Neither runs the Tiptap→TemplateDocument narrow on the typing path.
  const getDocumentRef = useRef<(() => TemplateDocument) | null>(null);
  const [mediaDoc, setMediaDoc] = useState<TemplateDocument>(initialContent);
  const refreshMedia = useDebouncedCallback(
    (getDocument: () => TemplateDocument) => setMediaDoc(getDocument()),
    250,
  );
  const resolveImageUrl = useTemplateImageUrls(mediaDoc);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const isMobile = useIsMobile();
  const [moreOpen, setMoreOpen] = useState(false);

  const lowerType = GQL_TO_TYPE[type];
  const referenced = template?.referencedByCount ?? 0;
  // Type is chosen at creation (via the create menu) and is immutable thereafter.
  const typeLocked = true;
  const isEmailType = templateSupportsSubject(lowerType);
  // Preview-as-attendee renders a SAVED attendee-context template (briefing page
  // or attendee email) via the production render path.
  const canPreview = template !== null && supportsAttendeePreview(lowerType);
  // Send is a manage-only action for a SAVED attendee_email template.
  const canSend = template !== null && supportsAttendeeEmailSend(lowerType);
  const readOnly = !canManage;

  const variableCatalog = useMemo(
    () => buildVariableScopeGroups(lowerType, t),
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
  // The event-header logo tile shows the event monogram (derived from its name),
  // falling back to a generic glyph when the name isn't loaded yet.
  const eventInitials = initialsFromName(itemsData?.eventBySlug?.name ?? "");

  // High-level dirty areas, so the save bar can report a real count ("2 unsaved
  // changes") rather than a boolean. Cleared on a successful save.
  const [dirtyAreas, setDirtyAreas] = useState<ReadonlySet<DirtyArea>>(
    () => new Set(),
  );
  const markDirty = (area: DirtyArea) => {
    setDirtyAreas((prev) => {
      if (prev.has(area)) return prev;
      const next = new Set(prev);
      next.add(area);
      return next;
    });
    setSaveState("dirty");
    onDirtyChange(true);
  };

  const save = async () => {
    if (!canManage) return;
    // Full validation runs here (the per-keystroke editing path stays cheap).
    // Pull the current document from the editor lazily; fall back to the loaded
    // content when nothing has been edited yet. Editor content is structurally
    // valid by construction, so this is a safety net that also avoids a doomed
    // server round-trip on a malformed document.
    const currentDocument = getDocumentRef.current?.() ?? initialContent;
    // Definition-aware validation mirrors the backend contract (required blocks +
    // required email subject), so an invalid document never makes a doomed round
    // trip. The backend remains the source of truth.
    const validation = validateTemplateForSave({
      type: lowerType,
      rawSubject: subject,
      content: currentDocument,
    });
    if (!validation.ok) {
      setSaveState("error");
      setError(
        validation.reason === "subject"
          ? t("templates.detail.subjectRequired")
          : validation.message,
      );
      return;
    }
    const validContent = validation.content;
    const subjectValue = validation.subject;
    setSaveState("saving");
    setError(null);
    try {
      if (template) {
        await onUpdate(template.id, {
          name,
          type,
          description: description.trim() ? description : null,
          subject: subjectValue,
          content: validContent,
          styleConfiguration: style,
        });
        setSaveState("saved");
        setDirtyAreas(new Set());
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
          subject: subjectValue,
          content: validContent,
          styleConfiguration: style,
        });
        if (created) {
          setSaveState("saved");
          setDirtyAreas(new Set());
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

  const canSave =
    name.trim().length > 0 && (!isEmailType || subject.trim().length > 0);
  // Desktop action-row overflow holds only the manage actions (send / archive).
  const hasManageMenu = canManage && (canSend || template !== null);
  // Mobile folds attendee preview into the same "…" sheet as the manage actions.
  const canShowMore = canPreview || hasManageMenu;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {isMobile ? null : (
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
            canManage ? <SaveStatusIndicator state={saveState} /> : undefined
          }
        />
      )}
      <div className="flex min-h-0 flex-1 flex-col">
        <BlockEditor
          templateType={lowerType}
          content={initialContent}
          variableCatalog={variableCatalog}
          conditionCatalog={conditionCatalog}
          styleConfiguration={style}
          readOnly={readOnly}
          saveBarVisible={
            canManage && saveState !== "idle" && saveState !== "saved"
          }
          uploadHandler={uploadHandler}
          resolveImageUrl={resolveImageUrl}
          placeholder={t("templates.editor.canvas.placeholder")}
          typeValue={lowerType}
          typeLocked={typeLocked}
          referencedCount={referenced}
          lastSavedAt={template?.updatedAt ?? null}
          eventInitials={eventInitials}
          onTypeChange={(next) => {
            setType(TYPE_TO_GQL[next]);
            markDirty("metadata");
          }}
          onDocChange={(getDocument) => {
            getDocumentRef.current = getDocument;
            markDirty("content");
            refreshMedia.call(getDocument);
          }}
          onStyleChange={(next) => {
            setStyle(next);
            markDirty("style");
          }}
          panelOpen={panelOpen}
          onPanelOpenChange={setPanelOpen}
          headerActions={
            <>
              {canPreview ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setPreviewOpen(true)}
                >
                  <EyeIcon className="size-4" data-icon="inline-start" />
                  {t("templates.actions.previewAs")}
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant={panelOpen ? "outline" : "ghost"}
                aria-pressed={panelOpen}
                className={
                  panelOpen
                    ? "border-primary text-primary hover:text-primary"
                    : undefined
                }
                onClick={() => setPanelOpen((open) => !open)}
              >
                <Sun className="size-4" data-icon="inline-start" />
                {t("templates.properties.title")}
              </Button>
              {hasManageMenu ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t("templates.actions.more")}
                      />
                    }
                  >
                    <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    {canSend && canManage ? (
                      <DropdownMenuItem onClick={() => setSendOpen(true)}>
                        <SendIcon aria-hidden="true" />
                        {t("templates.send.title")}
                      </DropdownMenuItem>
                    ) : null}
                    {template && canManage ? (
                      template.status === "ARCHIVED" ? (
                        <DropdownMenuItem
                          onClick={() => onRestore(template.id)}
                        >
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
                      )
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </>
          }
          subject={subject}
          onSubjectChange={(next) => {
            setSubject(next);
            markDirty("subject");
          }}
          mobileActionBar={isMobile}
          header={
            isMobile ? (
              <MobileEditorHeader
                title={
                  template
                    ? name.trim() || t("templates.detail.titleFallback")
                    : t("templates.detail.newTitle")
                }
                typeLabel={t(`templates.types.${lowerType}`)}
                unsaved={saveState === "dirty"}
                onBack={onCancel}
                onMore={canShowMore ? () => setMoreOpen(true) : undefined}
              />
            ) : (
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
                onNameChange={(next) => {
                  setName(next);
                  markDirty("metadata");
                }}
                onDescriptionChange={(next) => {
                  setDescription(next);
                  markDirty("metadata");
                }}
              />
            )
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
              isMobile ? (
                <MobileSaveBar
                  state={saveState}
                  canSave={canSave}
                  unsavedCount={dirtyAreas.size}
                  onSave={() => void save()}
                />
              ) : (
                <TemplateSaveBar
                  state={saveState}
                  canSave={canSave}
                  unsavedCount={dirtyAreas.size}
                  onCancel={onCancel}
                  onSave={() => void save()}
                />
              )
            ) : null
          }
        />
      </div>
      {canPreview && template ? (
        <PreviewAsAttendeeDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          templateId={template.id}
          eventId={eventId}
          isEmail={isEmailType}
        />
      ) : null}
      {canSend && canManage && template ? (
        <SendAttendeeEmailDialog
          open={sendOpen}
          onOpenChange={setSendOpen}
          templateId={template.id}
          templateName={template.name}
          subject={template.subject ?? ""}
          eventId={eventId}
        />
      ) : null}
      {isMobile && canShowMore ? (
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="gap-0 rounded-t-2xl p-0"
          >
            <div
              className="mx-auto mt-2.5 h-1.5 w-9 rounded-full bg-muted-foreground/30"
              aria-hidden="true"
            />
            <SheetTitle className="sr-only">
              {t("templates.actions.more")}
            </SheetTitle>
            <div className="flex flex-col py-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {canPreview ? (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setPreviewOpen(true);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted"
                >
                  <EyeIcon className="size-4 text-text-3" aria-hidden="true" />
                  {t("templates.actions.previewAs")}
                </button>
              ) : null}
              {canSend && canManage ? (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setSendOpen(true);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted"
                >
                  <SendIcon className="size-4 text-text-3" aria-hidden="true" />
                  {t("templates.send.title")}
                </button>
              ) : null}
              {template && canManage ? (
                template.status === "ARCHIVED" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onRestore(template.id);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted"
                  >
                    <RotateCcwIcon
                      className="size-4 text-text-3"
                      aria-hidden="true"
                    />
                    {t("templates.actions.restore")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onArchive(template.id);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-destructive text-sm hover:bg-muted"
                  >
                    <ArchiveIcon className="size-4" aria-hidden="true" />
                    {t("templates.actions.archive")}
                  </button>
                )
              ) : null}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  );
};
