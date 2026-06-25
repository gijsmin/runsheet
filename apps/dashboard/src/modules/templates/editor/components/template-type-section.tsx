import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { type TemplateType, templateTypeValues } from "@runsheet/validation";

export type TemplateTypeSectionProps = {
  value: TemplateType;
  onChange: (next: TemplateType) => void;
  locked: boolean;
  disabled: boolean;
};

/**
 * "Template type" section of the styles panel. Presents the four template types
 * with human-readable labels; disabled (with a hint) while the template is
 * referenced by a guestlist.
 */
export const TemplateTypeSection = ({
  value,
  onChange,
  locked,
  disabled,
}: TemplateTypeSectionProps) => {
  const t = useTranslation();
  return (
    <section className="flex flex-col gap-1.5">
      <Label className="font-medium text-text-3 text-xxs uppercase tracking-wide">
        {t("templates.detail.templateTypeLabel")}
      </Label>
      <Select
        value={value}
        disabled={disabled || locked}
        onValueChange={(next) => onChange(next as TemplateType)}
      >
        <SelectTrigger
          size="sm"
          className="w-full"
          aria-label={t("templates.detail.typeLabel")}
        >
          <SelectValue>
            {(selected) =>
              selected
                ? t(`templates.types.${selected}` as TranslationKey)
                : null
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {templateTypeValues.map((type) => (
            <SelectItem key={type} value={type}>
              {t(`templates.types.${type}` as TranslationKey)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {locked ? (
        <p className="text-text-3 text-xxs">
          {t("templates.detail.typeLockedHint")}
        </p>
      ) : null}
    </section>
  );
};
