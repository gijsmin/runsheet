import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Separator } from "@runsheet/ui/components/ui/separator";
import type {
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import {
  cardRadiusToStepIndex,
  contentSpacingToStepIndex,
  paddingDensityToStepIndex,
  stepIndexToCardRadius,
  stepIndexToContentSpacing,
  stepIndexToPaddingDensity,
} from "../lib/template-style";
import { ColorSwatchRow } from "./color-swatch-row";
import { StepSliderField } from "./step-slider-field";
import { TemplateTypeSection } from "./template-type-section";

/** Editable colour fields. Content background and content width stay fixed from
 *  `DEFAULT_TEMPLATE_STYLE` and are not exposed; card radius and padding density
 *  are edited via the Layout sliders below. */
const SURFACE_FIELDS = ["pageBackground"] as const;
const COLOR_FIELDS = [
  "accentColor",
  "textColor",
  "mutedTextColor",
  "borderColor",
] as const;
type ColorField = (typeof SURFACE_FIELDS | typeof COLOR_FIELDS)[number];

const FIELD_LABEL_KEY: Record<ColorField, TranslationKey> = {
  pageBackground: "templates.properties.pageBackground",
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
  <p className="font-medium text-text-3 text-[12px] uppercase tracking-wide">
    {children}
  </p>
);

/**
 * Template styles panel: template type, the editable colour fields (page
 * background under Surfaces; accent / text / muted / border under Colors), and
 * the Layout sliders (Corners → cardRadius, Padding → paddingDensity). Colour
 * fields are inline swatch strips with a custom spectrum picker; the layout
 * controls are semantic stepped sliders (no pixel values). Content background and
 * content width are intentionally fixed and not shown.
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

  // Semantic step labels — order matches CARD_RADIUS_STEPS / PADDING_DENSITY_STEPS.
  const cornerSteps = [
    t("templates.properties.cornersSquare"),
    t("templates.properties.cornersSoft"),
    t("templates.properties.cornersRounded"),
    t("templates.properties.cornersPill"),
  ];
  const paddingSteps = [
    t("templates.properties.paddingCompact"),
    t("templates.properties.paddingComfortable"),
    t("templates.properties.paddingRoomy"),
  ];
  const spacingSteps = [
    t("templates.properties.spacingTight"),
    t("templates.properties.spacingSnug"),
    t("templates.properties.spacingNormal"),
    t("templates.properties.spacingRelaxed"),
    t("templates.properties.spacingAiry"),
  ];

  const colorRow = (field: ColorField) => (
    <ColorSwatchRow
      key={field}
      label={t(FIELD_LABEL_KEY[field])}
      value={String(value[field])}
      palette={FIELD_PALETTE[field]}
      disabled={disabled}
      onChange={(next) => onChange({ ...value, [field]: next })}
    />
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-5 p-4">
      <TemplateTypeSection
        value={typeValue}
        onChange={onTypeChange}
        locked={typeLocked}
        disabled={disabled}
      />

      <Separator orientation="horizontal" className="mx-[-16px]" />

      <section className="flex flex-col gap-4">
        <SectionLabel>{t("templates.properties.surfaces")}</SectionLabel>
        {SURFACE_FIELDS.map((field) => colorRow(field))}
      </section>

      <Separator orientation="horizontal" className="mx-[-16px]" />

      <section className="flex flex-col gap-4">
        <SectionLabel>{t("templates.properties.colors")}</SectionLabel>
        {COLOR_FIELDS.map((field) => colorRow(field))}
      </section>

      <Separator orientation="horizontal" className="mx-[-16px]" />

      <section className="flex flex-col gap-4">
        <SectionLabel>{t("templates.properties.layout")}</SectionLabel>
        <StepSliderField
          label={t("templates.properties.corners")}
          steps={cornerSteps}
          index={cardRadiusToStepIndex(value.cardRadius)}
          onIndexChange={(next) =>
            onChange({ ...value, cardRadius: stepIndexToCardRadius(next) })
          }
          disabled={disabled}
        />
        <StepSliderField
          label={t("templates.properties.padding")}
          steps={paddingSteps}
          index={paddingDensityToStepIndex(value.paddingDensity)}
          onIndexChange={(next) =>
            onChange({
              ...value,
              paddingDensity: stepIndexToPaddingDensity(next),
            })
          }
          disabled={disabled}
        />
        <StepSliderField
          label={t("templates.properties.spacing")}
          steps={spacingSteps}
          index={contentSpacingToStepIndex(value.contentSpacing)}
          onIndexChange={(next) =>
            onChange({
              ...value,
              contentSpacing: stepIndexToContentSpacing(next),
            })
          }
          disabled={disabled}
        />
      </section>
    </div>
  );
};
