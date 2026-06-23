import { useTranslation } from "@runsheet/i18n";
import type {
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import { ColorSwatchRow } from "./color-swatch-row";
import { TemplateTypeSection } from "./template-type-section";

/** Curated page-background presets (includes the template default). */
const PAGE_BACKGROUND_PALETTE = [
  "#FFFFFF",
  "#F4F3EF",
  "#F7F7F8",
  "#F1F5F9",
  "#FFFBEB",
  "#ECFDF5",
  "#FAF5FF",
  "#1F2933",
] as const;

/**
 * Template styles panel. Only the page background is user-editable; every other
 * surface / colour / layout value is fixed from `DEFAULT_TEMPLATE_STYLE`, so the
 * panel stays focused and the editor renders consistently regardless of any
 * deprecated values a saved document may still carry.
 */
export const TemplateStylesForm = ({
  value,
  onChange,
  typeValue,
  onTypeChange,
  typeLocked,
  disabled,
}: {
  value: TemplateStyleConfiguration;
  onChange: (next: TemplateStyleConfiguration) => void;
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  disabled: boolean;
}) => {
  const t = useTranslation();

  return (
    <div className="flex flex-col gap-4 p-4">
      <TemplateTypeSection
        value={typeValue}
        onChange={onTypeChange}
        locked={typeLocked}
        disabled={disabled}
      />

      <ColorSwatchRow
        label={t("templates.properties.pageBackground")}
        value={value.pageBackground}
        palette={PAGE_BACKGROUND_PALETTE}
        disabled={disabled}
        onChange={(next) => onChange({ ...value, pageBackground: next })}
      />
    </div>
  );
};
