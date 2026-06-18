import { useTranslation } from "@runsheet/i18n";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { GlobeIcon } from "lucide-react";
import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Controller } from "react-hook-form";
import type { ProfileFormValues } from "@/modules/account/hooks/use-profile-form";

type LanguageFieldProps = {
  form: UseFormReturn<ProfileFormValues>;
};

/** Language picker. Only `EN` (English) ships in MVP. */
export const LanguageField = ({ form }: LanguageFieldProps) => {
  const t = useTranslation();
  const fieldId = useId();
  const helpId = `${fieldId}-help`;

  return (
    <Controller
      control={form.control}
      name="language"
      render={({ field }) => (
        <Field>
          <FieldLabel htmlFor={fieldId}>
            {t("account.profile.language.label")}
          </FieldLabel>
          <Select
            value={field.value}
            onValueChange={(next) => {
              if (next === "EN") field.onChange(next);
            }}
          >
            <SelectTrigger
              id={fieldId}
              size="sm"
              className="w-full"
              aria-describedby={helpId}
            >
              <GlobeIcon aria-hidden="true" className="size-4 text-text-3" />
              <SelectValue placeholder={t("account.profile.language.label")}>
                {t("account.profile.language.options.en")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EN">
                {t("account.profile.language.options.en")}
              </SelectItem>
            </SelectContent>
          </Select>
          <FieldDescription id={helpId}>
            {t("account.profile.language.helper")}
          </FieldDescription>
        </Field>
      )}
    />
  );
};
