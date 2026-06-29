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
import { StepSliderField } from "./step-slider-field";
import { StyleColorRow } from "./style-color-row";
import { TemplateMetaBlock } from "./template-meta-block";

/** Editable colour tokens, in panel order. Content background and content width
 *  stay fixed from `DEFAULT_TEMPLATE_STYLE` and are intentionally not exposed;
 *  card radius / padding / spacing are edited via the Layout sliders below. */
const COLOR_FIELDS = [
  "pageBackground",
  "accentColor",
  "textColor",
  "mutedTextColor",
  "borderColor",
] as const;
type ColorField = (typeof COLOR_FIELDS)[number];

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
  <p className="font-medium text-[12px] text-text-3 uppercase tracking-wide">
    {children}
  </p>
);

/**
 * Template styles panel body: the editable colour tokens as compact swatch rows
 * (page background, accent, text, muted, border), the Layout sliders (Corners →
 * cardRadius, Padding → paddingDensity, Spacing → contentSpacing) as semantic
 * stepped controls, and a bottom Template metadata block (type, referenced-by,
 * last saved). Content background and content width stay fixed and are not shown.
 */
export const TemplateStylesForm = ({
  value,
  onChange,
  typeValue,
  onTypeChange,
  typeLocked,
  disabled,
  referencedCount = 0,
  lastSavedAt = null,
}: {
  value: TemplateStyleConfiguration;
  onChange: (next: TemplateStyleConfiguration) => void;
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  disabled: boolean;
  referencedCount?: number;
  lastSavedAt?: string | null;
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

  return (
    <div className="flex flex-col gap-5 p-4">
      <section className="flex flex-col gap-3">
        <SectionLabel>{t("templates.properties.colors")}</SectionLabel>
        {COLOR_FIELDS.map((field) => (
          <StyleColorRow
            key={field}
            label={t(FIELD_LABEL_KEY[field])}
            value={String(value[field])}
            palette={FIELD_PALETTE[field]}
            disabled={disabled}
            onChange={(next) => onChange({ ...value, [field]: next })}
          />
        ))}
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

      <Separator orientation="horizontal" className="mx-[-16px]" />

      <TemplateMetaBlock
        typeValue={typeValue}
        onTypeChange={onTypeChange}
        typeLocked={typeLocked}
        referencedCount={referencedCount}
        lastSavedAt={lastSavedAt}
        disabled={disabled}
      />
    </div>
  );
};
