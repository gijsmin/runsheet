import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { ColorPicker } from "@runsheet/ui/components/forms/colorpicker";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  type PaddingDensity,
  paddingDensityValues,
  type TemplateStyleConfiguration,
} from "@runsheet/validation";

const SURFACE_FIELDS = ["pageBackground", "contentBackground"] as const;
const COLOR_FIELDS = [
  "accentColor",
  "textColor",
  "mutedTextColor",
  "borderColor",
] as const;

const FIELD_LABEL_KEY: Record<string, TranslationKey> = {
  pageBackground: "templates.properties.pageBackground",
  contentBackground: "templates.properties.contentBackground",
  accentColor: "templates.properties.accentColor",
  textColor: "templates.properties.textColor",
  mutedTextColor: "templates.properties.mutedTextColor",
  borderColor: "templates.properties.borderColor",
};

const SectionLabel = ({ children }: { children: string }) => (
  <p className="font-medium text-text-3 text-xxs uppercase tracking-wide">
    {children}
  </p>
);

export const TemplateStylesForm = ({
  value,
  onChange,
  disabled,
}: {
  value: TemplateStyleConfiguration;
  onChange: (next: TemplateStyleConfiguration) => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const set = (patch: Partial<TemplateStyleConfiguration>) =>
    onChange({ ...value, ...patch });

  const colorRow = (field: keyof TemplateStyleConfiguration) => {
    const label = t(FIELD_LABEL_KEY[field] ?? "templates.properties.title");
    const hex = String(value[field]);
    return (
      <div key={field} className="flex items-center justify-between gap-2">
        <Label className="text-text-2 text-xs">{label}</Label>
        <div className="flex items-center gap-2">
          <span className="font-mono text-text-3 text-xxs">{hex}</span>
          <ColorPicker
            ariaLabel={label}
            value={hex}
            disabled={disabled}
            triggerSize="sm"
            onValueChange={(next) => set({ [field]: next })}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      <AlertMessage tone="info" size="sm">
        {t("templates.properties.stylesNote")}
      </AlertMessage>

      <section className="flex flex-col gap-2">
        <SectionLabel>{t("templates.properties.surfaces")}</SectionLabel>
        {SURFACE_FIELDS.map((field) => colorRow(field))}
      </section>

      <section className="flex flex-col gap-2">
        <SectionLabel>{t("templates.properties.colors")}</SectionLabel>
        {COLOR_FIELDS.map((field) => colorRow(field))}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel>{t("templates.properties.layout")}</SectionLabel>
        <div className="flex items-center justify-between gap-2">
          <Label className="text-text-2 text-xs">
            {t("templates.properties.contentWidth")}
          </Label>
          <Input
            type="number"
            size="sm"
            className="w-24"
            disabled={disabled}
            value={value.contentWidth}
            min={320}
            max={1200}
            onChange={(event) =>
              set({
                contentWidth: Number(event.target.value) || value.contentWidth,
              })
            }
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label className="text-text-2 text-xs">
            {t("templates.properties.cardRadius")}
          </Label>
          <Input
            type="number"
            size="sm"
            className="w-24"
            disabled={disabled}
            value={value.cardRadius}
            min={0}
            max={48}
            onChange={(event) =>
              set({ cardRadius: Number(event.target.value) || 0 })
            }
          />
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
