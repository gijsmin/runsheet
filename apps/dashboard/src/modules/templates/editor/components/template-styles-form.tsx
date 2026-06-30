import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Label } from "@runsheet/ui/components/ui/label";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { Slider } from "@runsheet/ui/components/ui/slider";
import type {
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import type { CSSProperties } from "react";
import {
  contentSpacingToStepIndex,
  paddingDensityToStepIndex,
  stepIndexToContentSpacing,
  stepIndexToPaddingDensity,
} from "../lib/template-style";
import { StepSliderField } from "./step-slider-field";
import { StyleColorRow } from "./style-color-row";
import { TemplateMetaBlock } from "./template-meta-block";

/** Editable colour tokens, in panel order. Muted text and content width stay
 *  fixed from `DEFAULT_TEMPLATE_STYLE` and are intentionally not exposed. */
const COLOR_FIELDS = [
  "pageBackground",
  "contentBackground",
  "accentColor",
  "textColor",
  "borderColor",
] as const;
type ColorField = (typeof COLOR_FIELDS)[number];

const FIELD_LABEL_KEY: Record<ColorField, TranslationKey> = {
  pageBackground: "templates.properties.pageBackground",
  contentBackground: "templates.properties.contentBackground",
  accentColor: "templates.properties.accentColor",
  textColor: "templates.properties.textColor",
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
    "#FCFCFD",
    "#F8FAFC",
    "#FAFAF9",
    "#F9FAFB",
    "#FFFBEB",
    "#F5F3FF",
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

/** Card-corner radius is a free 0–24px value (shown in px). */
const CARD_RADIUS_MAX = 24;
/** Representative px per padding step (compact / comfortable / spacious). */
const PADDING_PX = [16, 24, 32] as const;
/** Representative px per spacing step (tight / snug / normal / relaxed / airy). */
const SPACING_PX = [8, 10, 12, 16, 20] as const;

const SectionLabel = ({ children }: { children: string }) => (
  <p className="font-medium text-[12px] text-text-3 uppercase tracking-wide">
    {children}
  </p>
);

/**
 * Template styles panel body: the editable colour tokens as compact swatch rows
 * (page background, content background, accent, text, card border), the Layout
 * controls (card radius / section padding / card spacing) with px readouts, and
 * a bottom Template metadata block (type, referenced-by, last saved). Muted text
 * and content width stay fixed and are not shown.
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
  const px = (n: number) => t("templates.properties.pxValue", { value: n });
  const paddingSteps = PADDING_PX.map(px);
  const spacingSteps = SPACING_PX.map(px);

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

      {/* Re-point --primary to the template accent so the sliders' track + thumb
          tint with the accent (mirrors the v3 design — green accent → green
          slider), without a separate arbitrary-colour class. */}
      <section
        className="flex flex-col gap-4"
        style={{ "--primary": String(value.accentColor) } as CSSProperties}
      >
        <SectionLabel>{t("templates.properties.layout")}</SectionLabel>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-text-2 text-xs">
              {t("templates.properties.cardRadius")}
            </Label>
            <span className="text-text-3 text-xs">{px(value.cardRadius)}</span>
          </div>
          <Slider
            aria-label={t("templates.properties.cardRadius")}
            value={value.cardRadius}
            min={0}
            max={CARD_RADIUS_MAX}
            step={1}
            disabled={disabled}
            onValueChange={(next) =>
              onChange({
                ...value,
                cardRadius: typeof next === "number" ? next : (next[0] ?? 0),
              })
            }
          />
        </div>
        <StepSliderField
          label={t("templates.properties.sectionPadding")}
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
          label={t("templates.properties.cardSpacing")}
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
