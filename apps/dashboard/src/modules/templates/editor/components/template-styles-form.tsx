import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Separator } from "@runsheet/ui/components/ui/separator";
import type {
  BlockSpacing,
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import {
  BLOCK_SPACING_OPTIONS,
  type CardRadiusOption,
  cardRadiusOptionToValue,
  cardRadiusToOption,
} from "../lib/template-style";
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

const CARD_RADIUS_LABEL_KEY: Record<CardRadiusOption, TranslationKey> = {
  none: "templates.properties.cardRadiusNone",
  soft: "templates.properties.cardRadiusSoft",
  round: "templates.properties.cardRadiusRound",
  pill: "templates.properties.cardRadiusPill",
};

const CARD_RADIUS_OPTIONS: readonly CardRadiusOption[] = [
  "none",
  "soft",
  "round",
  "pill",
];

const BLOCK_SPACING_LABEL_KEY: Record<BlockSpacing, TranslationKey> = {
  compact: "templates.properties.blockSpacingCompact",
  regular: "templates.properties.blockSpacingRegular",
  spacious: "templates.properties.blockSpacingSpacious",
};

const SectionLabel = ({ children }: { children: string }) => (
  <p className="font-medium text-[12px] text-text-3 uppercase tracking-wide">
    {children}
  </p>
);

/**
 * Template styles panel body: editable colour tokens as compact swatch rows
 * (page background, content background, accent, text, card border), a discrete
 * card-radius control, and the Template metadata block (type, referenced-by,
 * last saved). Muted text and content width stay fixed and are not shown.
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
  const radiusOption = cardRadiusToOption(value.cardRadius);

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

      <section className="flex flex-col gap-3">
        <SectionLabel>{t("templates.properties.layout")}</SectionLabel>
        <div className="flex flex-col gap-1.5">
          <span className="text-text-2 text-xs">
            {t("templates.properties.cardRadius")}
          </span>
          <SegmentedControl
            ariaLabel={t("templates.properties.cardRadius")}
            className="w-full [&>button]:flex-1"
            options={CARD_RADIUS_OPTIONS.map((option) => ({
              value: option,
              label: t(CARD_RADIUS_LABEL_KEY[option]),
              disabled,
            }))}
            value={radiusOption}
            onValueChange={(next) =>
              onChange({ ...value, cardRadius: cardRadiusOptionToValue(next) })
            }
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-text-2 text-xs">
            {t("templates.properties.blockSpacing")}
          </span>
          <SegmentedControl
            ariaLabel={t("templates.properties.blockSpacing")}
            className="w-full [&>button]:flex-1"
            options={BLOCK_SPACING_OPTIONS.map((option) => ({
              value: option.value,
              label: t(BLOCK_SPACING_LABEL_KEY[option.value]),
              disabled,
            }))}
            value={value.blockSpacing}
            onValueChange={(next) => onChange({ ...value, blockSpacing: next })}
          />
        </div>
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
