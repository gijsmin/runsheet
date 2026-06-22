import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Label } from "@runsheet/ui/components/ui/label";
import { Slider } from "@runsheet/ui/components/ui/slider";
import {
  type PaddingDensity,
  paddingDensityValues,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import { ColorSwatchRow } from "./color-swatch-row";
import { TemplateTypeSection } from "./template-type-section";

const SURFACE_FIELDS = ["pageBackground", "contentBackground"] as const;
const COLOR_FIELDS = [
  "accentColor",
  "textColor",
  "mutedTextColor",
  "borderColor",
] as const;
type ColorField = (typeof SURFACE_FIELDS | typeof COLOR_FIELDS)[number];

const FIELD_LABEL_KEY: Record<ColorField, TranslationKey> = {
  pageBackground: "templates.properties.pageBackground",
  contentBackground: "templates.properties.contentBackground",
  accentColor: "templates.properties.accentColor",
  textColor: "templates.properties.textColor",
  mutedTextColor: "templates.properties.mutedTextColor",
  borderColor: "templates.properties.borderColor",
};

/** Curated preset swatches per field — each list includes the template default. */
const FIELD_PALETTE: Record<ColorField, readonly string[]> = {
  pageBackground: [
    "#FFFFFF",
    "#F4F3EF",
    "#F7F7F8",
    "#F1F5F9",
    "#FFFBEB",
    "#ECFDF5",
    "#FAF5FF",
    "#1F2933",
  ],
  contentBackground: [
    "#FFFFFF",
    "#F8FAFC",
    "#FFFBEB",
    "#F0FDF4",
    "#FAF5FF",
    "#F9FAFB",
    "#FEF2F2",
    "#0F172A",
  ],
  accentColor: [
    "#1E5C7E",
    "#4F5BC4",
    "#0EA5E9",
    "#2563EB",
    "#7C3AED",
    "#DB2777",
    "#059669",
    "#EA580C",
  ],
  textColor: [
    "#1F2933",
    "#111827",
    "#0F172A",
    "#374151",
    "#1E293B",
    "#3F3F46",
    "#292524",
    "#000000",
  ],
  mutedTextColor: [
    "#6B7280",
    "#64748B",
    "#71717A",
    "#78716C",
    "#94A3B8",
    "#9CA3AF",
    "#475569",
    "#525252",
  ],
  borderColor: [
    "#E5E7EB",
    "#E2E8F0",
    "#D1D5DB",
    "#E4E4E7",
    "#E7E5E4",
    "#CBD5E1",
    "#F3F4F6",
    "#D4D4D8",
  ],
};

const SectionLabel = ({ children }: { children: string }) => (
  <p className="font-medium text-text-3 text-xxs uppercase tracking-wide">
    {children}
  </p>
);

const sliderValue = (next: number | readonly number[], fallback: number) =>
  Array.isArray(next) ? (next[0] ?? fallback) : (next as number);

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
  const set = (patch: Partial<TemplateStyleConfiguration>) =>
    onChange({ ...value, ...patch });

  const colorRow = (field: ColorField) => (
    <ColorSwatchRow
      key={field}
      label={t(FIELD_LABEL_KEY[field])}
      value={String(value[field])}
      palette={FIELD_PALETTE[field]}
      disabled={disabled}
      onChange={(next) => set({ [field]: next })}
    />
  );

  return (
    <div className="flex flex-col gap-4 p-4">
      <AlertMessage tone="info" size="sm">
        {t("templates.properties.stylesNote")}
      </AlertMessage>

      <TemplateTypeSection
        value={typeValue}
        onChange={onTypeChange}
        locked={typeLocked}
        disabled={disabled}
      />

      <section className="flex flex-col gap-2.5">
        <SectionLabel>{t("templates.properties.surfaces")}</SectionLabel>
        {SURFACE_FIELDS.map((field) => colorRow(field))}
      </section>

      <section className="flex flex-col gap-2.5">
        <SectionLabel>{t("templates.properties.colors")}</SectionLabel>
        {COLOR_FIELDS.map((field) => colorRow(field))}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel>{t("templates.properties.layout")}</SectionLabel>
        <div className="flex items-center gap-3">
          <Label className="w-24 shrink-0 text-text-2 text-xs">
            {t("templates.properties.cardRadius")}
          </Label>
          <Slider
            className="flex-1"
            min={0}
            max={48}
            value={[value.cardRadius]}
            disabled={disabled}
            aria-label={t("templates.properties.cardRadius")}
            onValueChange={(next) =>
              set({ cardRadius: sliderValue(next, value.cardRadius) })
            }
          />
          <span className="w-12 shrink-0 text-right font-mono text-text-3 text-xs">
            {value.cardRadius}px
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Label className="w-24 shrink-0 text-text-2 text-xs">
            {t("templates.properties.contentWidth")}
          </Label>
          <Slider
            className="flex-1"
            min={320}
            max={1200}
            step={10}
            value={[value.contentWidth]}
            disabled={disabled}
            aria-label={t("templates.properties.contentWidth")}
            onValueChange={(next) =>
              set({ contentWidth: sliderValue(next, value.contentWidth) })
            }
          />
          <span className="w-12 shrink-0 text-right font-mono text-text-3 text-xs">
            {value.contentWidth}px
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-text-2 text-xs">
            {t("templates.properties.paddingDensity")}
          </Label>
          <SegmentedControl<PaddingDensity>
            size="sm"
            ariaLabel={t("templates.properties.paddingDensity")}
            value={value.paddingDensity ?? "comfortable"}
            onValueChange={(next) => set({ paddingDensity: next })}
            options={paddingDensityValues.map((density) => ({
              value: density,
              label: t(
                `templates.properties.density${
                  density.charAt(0).toUpperCase() + density.slice(1)
                }` as TranslationKey,
              ),
            }))}
          />
        </div>
      </section>
    </div>
  );
};
