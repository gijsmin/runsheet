import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { getTemplateDefinition, type TemplateType } from "@runsheet/validation";
import { FileTextIcon, MailIcon } from "lucide-react";

export type TemplateEditorHeaderProps = {
  isNew: boolean;
  readOnly: boolean;
  name: string;
  description: string;
  type: TemplateType;
  /** Lifecycle status of a saved template; `null` for an unsaved/new one. */
  status: "active" | "archived" | null;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
};

const SURFACE_KEY = {
  page: "templates.surfaces.page",
  email: "templates.surfaces.email",
  portal: "templates.surfaces.portal",
} as const;

/**
 * Title block for the template editor: an inline-editable name as the title,
 * then the type · surface · status pills, then a secondary description field.
 * Name and description are controlled drafts (committed by the save bar, not
 * inline). No icon tile and no type-locked/referenced clutter — the referenced
 * count lives in the styles panel meta (v3).
 */
export const TemplateEditorHeader = ({
  isNew,
  readOnly,
  name,
  description,
  type,
  status,
  onNameChange,
  onDescriptionChange,
}: TemplateEditorHeaderProps) => {
  const t = useTranslation();
  const typeLabel = t(`templates.types.${type}`);
  const surface = getTemplateDefinition(type).surface;
  const TypeIcon = surface === "email" ? MailIcon : FileTextIcon;

  return (
    <div
      data-component="TemplateEditorHeader"
      className="shrink-0 bg-canvas px-4 pt-4 md:px-6"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <input
          value={name}
          disabled={readOnly}
          placeholder={
            isNew
              ? t("templates.detail.newTitle")
              : t("templates.detail.namePlaceholder")
          }
          aria-label={t("templates.detail.nameLabel")}
          onChange={(event) => onNameChange(event.target.value)}
          className="field-sizing-content min-w-[10rem] max-w-full border-none bg-transparent p-0 font-semibold text-foreground text-lg leading-tight outline-none placeholder:font-semibold placeholder:text-text-4 disabled:opacity-100"
        />
        <Badge variant="outline" className="gap-1 font-medium text-text-2">
          <TypeIcon className="size-3" aria-hidden="true" />
          {typeLabel}
        </Badge>
        <Badge variant="secondary" className="font-medium text-text-3">
          {t(SURFACE_KEY[surface])}
        </Badge>
        {status === "active" ? (
          <StatusBadge
            tone="success"
            label={t("templates.detail.statusActive")}
          />
        ) : null}
        {status === "archived" ? (
          <StatusBadge
            tone="neutral"
            label={t("templates.detail.statusArchived")}
          />
        ) : null}
      </div>

      <input
        value={description}
        disabled={readOnly}
        placeholder={t("templates.detail.descriptionPlaceholder")}
        aria-label={t("templates.detail.descriptionLabel")}
        onChange={(event) => onDescriptionChange(event.target.value)}
        className="mt-2 w-full border-none bg-transparent p-0 text-sm text-text-2 outline-none placeholder:text-text-4 disabled:opacity-100"
      />
    </div>
  );
};
