import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import {
  DEFAULT_TEMPLATE_STYLE,
  emptyTemplateDocument,
  parseTemplateDocument,
  parseTemplateStyleConfiguration,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import { ArchiveIcon, RotateCcwIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type {
  CreateTemplateInput,
  TemplateRecord,
  UpdateTemplateInput,
} from "../api/use-template-mutations";
import { TemplateEditor } from "../editor/core/template-editor";
import type { TemplateUploadHandler } from "../editor/core/editor-state";
import { buildInsertMenuBlocks } from "../editor/registries/template-block-registry";
import { buildVariableScopeGroups } from "../editor/registries/template-variable-catalog";
import { type SaveState, TemplateSaveBar } from "./save-bar";
import type { TemplateDetailMode } from "./types";

type GqlTemplateType = TemplateRecord["type"];

const GQL_TO_TYPE: Record<string, TemplateType> = {
  BRIEFING_PAGE: "briefing_page",
  ORDER_PAGE: "order_page",
  ATTENDEE_EMAIL: "attendee_email",
  ORDER_EMAIL: "order_email",
};

const TYPE_OPTIONS: GqlTemplateType[] = [
  "BRIEFING_PAGE",
  "ORDER_PAGE",
  "ATTENDEE_EMAIL",
  "ORDER_EMAIL",
];

const DetailMessage = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
    <p className="font-medium text-sm text-text-1">{title}</p>
    <p className="text-text-3 text-xs">{description}</p>
  </div>
);

type FormProps = {
  template: TemplateRecord | null;
  canManage: boolean;
  uploadHandler: TemplateUploadHandler;
  onCreate: (input: CreateTemplateInput) => Promise<{ id: string } | null>;
  onUpdate: (
    templateId: string,
    input: UpdateTemplateInput,
  ) => Promise<unknown>;
  onClose: () => void;
  onArchive: (templateId: string) => void;
  onRestore: (templateId: string) => void;
  onDirtyChange: (dirty: boolean) => void;
};

const TemplateEditorForm = ({
  template,
  canManage,
  uploadHandler,
  onCreate,
  onUpdate,
  onClose,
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
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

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
      } else {
        await onCreate({
          name,
          type,
          description: description.trim() ? description : null,
          content,
          styleConfiguration: style,
        });
      }
      setSaveState("saved");
      onDirtyChange(false);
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
    <div className="flex h-full min-h-0 flex-col">
      <WorkspacePaneTopbar
        breadcrumbs={[
          { label: t("templates.title") },
          { label: name.trim() || t("templates.detail.titleFallback") },
        ]}
        action={
          template && canManage ? (
            template.status === "ARCHIVED" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onRestore(template.id)}
              >
                <RotateCcwIcon className="size-4" data-icon="inline-start" />
                {t("templates.actions.restore")}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onArchive(template.id)}
              >
                <ArchiveIcon className="size-4" data-icon="inline-start" />
                {t("templates.actions.archive")}
              </Button>
            )
          ) : null
        }
      />
      <div className="flex flex-col gap-3 border-border-1 border-b bg-surface px-4 py-3">
        <Input
          value={name}
          disabled={readOnly}
          placeholder={t("templates.detail.namePlaceholder")}
          aria-label={t("templates.detail.nameLabel")}
          onChange={(event) => {
            setName(event.target.value);
            markDirty();
          }}
        />
        <Input
          value={description}
          disabled={readOnly}
          placeholder={t("templates.detail.descriptionPlaceholder")}
          aria-label={t("templates.detail.descriptionLabel")}
          onChange={(event) => {
            setDescription(event.target.value);
            markDirty();
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={type}
            disabled={readOnly || typeLocked}
            onValueChange={(value) => {
              setType(value as GqlTemplateType);
              markDirty();
            }}
          >
            <SelectTrigger size="sm" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPE_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {t(
                    `templates.types.${option.toLowerCase()}` as TranslationKey,
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {referenced > 0 ? (
            <span className="rounded bg-surface-2 px-2 py-1 text-text-2 text-xs">
              {t("templates.banners.referenced", { count: referenced })}
            </span>
          ) : null}
        </div>
        {typeLocked ? (
          <p className="text-text-3 text-xs">
            {t("templates.detail.typeLockedHint")}
          </p>
        ) : null}
        {error ? (
          <AlertMessage tone="error" size="sm">
            {error}
          </AlertMessage>
        ) : null}
      </div>

      <div className="min-h-0 flex-1">
        <TemplateEditor
          templateType={lowerType}
          content={content}
          variableCatalog={variableCatalog}
          blockRegistry={blockRegistry}
          styleConfiguration={style}
          readOnly={readOnly}
          uploadHandler={uploadHandler}
          onChange={(next) => {
            setContent(next);
            markDirty();
          }}
          onStyleChange={(next) => {
            setStyle(next);
            markDirty();
          }}
        />
      </div>

      {canManage ? (
        <TemplateSaveBar
          state={saveState}
          canSave={name.trim().length > 0}
          onCancel={onClose}
          onSave={() => void save()}
        />
      ) : null}
    </div>
  );
};

export const TemplateDetail = ({
  mode,
  ...formProps
}: {
  mode: TemplateDetailMode;
} & Omit<FormProps, "template">) => {
  const t = useTranslation();

  if (mode.kind === "empty") {
    return (
      <DetailMessage
        title={t("templates.detail.emptyTitle")}
        description={t("templates.detail.emptyDescription")}
      />
    );
  }
  if (mode.kind === "not-found") {
    return (
      <DetailMessage
        title={t("templates.detail.notFoundTitle")}
        description={t("templates.detail.notFoundDescription")}
      />
    );
  }

  const template = mode.kind === "edit" ? mode.template : null;
  return (
    <TemplateEditorForm
      key={template?.id ?? "new"}
      template={template}
      {...formProps}
    />
  );
};
