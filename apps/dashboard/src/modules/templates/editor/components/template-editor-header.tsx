import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { Badge } from "@runsheet/ui/components/ui/badge";
import type { TemplateType } from "@runsheet/validation";
import { FileTextIcon, LockIcon } from "lucide-react";

export type TemplateEditorHeaderProps = {
  isNew: boolean;
  readOnly: boolean;
  name: string;
  description: string;
  type: TemplateType;
  /** Lifecycle status of a saved template; `null` for an unsaved/new one. */
  status: "active" | "archived" | null;
  referencedCount: number;
  typeLocked: boolean;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
};

/**
 * Title block for the template editor canvas (mirrors `ItemEditorHeader`): doc
 * tile + inline-editable name as a title + status / type-locked badges, then a
 * type badge + referenced count, then a secondary description field. The name
 * and description are controlled drafts (committed by the save bar, not inline).
 */
export const TemplateEditorHeader = ({
  isNew,
  readOnly,
  name,
  description,
  type,
  status,
  referencedCount,
  typeLocked,
  onNameChange,
  onDescriptionChange,
}: TemplateEditorHeaderProps) => {
  const t = useTranslation();
  const typeLabel = t(`templates.types.${type}`);

  return (
    <div
      data-component="TemplateEditorHeader"
      className="shrink-0 border-border-1 border-b bg-surface px-4 py-4 md:px-6"
    >
      <div className="flex items-start gap-3">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-lg border border-border-2 bg-surface-2 text-text-3"
          aria-hidden="true"
        >
          <FileTextIcon className="size-5" />
        </span>

        <div className="min-w-0 flex-1">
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
            {typeLocked ? (
              <Badge
                variant="outline"
                className="gap-1 font-medium text-text-2"
              >
                <LockIcon className="size-3" aria-hidden="true" />
                {t("templates.detail.typeLocked")}
              </Badge>
            ) : null}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-text-3 text-xs">
            <StatusBadge variant="outline" tone="info" label={typeLabel} dot />
            {referencedCount > 0 ? (
              <>
                <span className="text-text-4" aria-hidden="true">
                  ·
                </span>
                <span>
                  {t("templates.banners.referenced", {
                    count: referencedCount,
                  })}
                </span>
              </>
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
      </div>
    </div>
  );
};
