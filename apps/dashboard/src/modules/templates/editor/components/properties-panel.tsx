import { useTranslation } from "@runsheet/i18n";
import {
  getTemplateDefinition,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import { TemplateStylesForm } from "./template-styles-form";

/**
 * Right properties panel — Template styles only. Block configuration lives in
 * the contextual popover (desktop) / docked bar + Sheet (mobile), so this panel
 * is stable while editing blocks and never switches on selection. Opening and
 * closing is owned by the topbar's "Template styles" toggle, so the panel has no
 * close affordance of its own.
 */
export const PropertiesPanel = ({
  style,
  onStyleChange,
  typeValue,
  onTypeChange,
  typeLocked,
  disabled,
  referencedCount = 0,
  lastSavedAt = null,
}: {
  style: TemplateStyleConfiguration;
  onStyleChange: (next: TemplateStyleConfiguration) => void;
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  disabled: boolean;
  referencedCount?: number;
  lastSavedAt?: string | null;
}) => {
  const t = useTranslation();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div>
          <header className="flex flex-col gap-1 px-4 pt-4">
            <p className="font-medium text-[11px] text-text-3 uppercase tracking-wide">
              {t("templates.properties.eyebrow")}
            </p>
            <h2 className="font-semibold text-base text-text-1">
              {t("templates.properties.title")}
            </h2>
            <p className="text-text-3 text-xs leading-relaxed">
              {t(
                getTemplateDefinition(typeValue).surface === "email"
                  ? "templates.properties.descriptionEmail"
                  : "templates.properties.descriptionPage",
              )}
            </p>
          </header>
          <TemplateStylesForm
            value={style}
            onChange={onStyleChange}
            typeValue={typeValue}
            onTypeChange={onTypeChange}
            typeLocked={typeLocked}
            disabled={disabled}
            referencedCount={referencedCount}
            lastSavedAt={lastSavedAt}
          />
        </div>
      </div>
    </div>
  );
};
