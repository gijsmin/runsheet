import { useTranslation } from "@runsheet/i18n";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import { InputGroupAddon } from "@runsheet/ui/components/ui/input-group";
import { ClockIcon } from "lucide-react";
import { useMemo } from "react";
import { getTimezoneOptions } from "@/modules/account/lib/timezone-options";

type EventTimezoneSelectProps = {
  id?: string | undefined;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean | undefined;
  ariaInvalid?: boolean | undefined;
  ariaDescribedBy?: string | undefined;
};

/**
 * Searchable IANA timezone picker for event forms (Settings → General and the
 * 0026 create flow). Presentational only: the caller owns form state.
 */
export const EventTimezoneSelect = ({
  id,
  value,
  onValueChange,
  disabled,
  ariaInvalid,
  ariaDescribedBy,
}: EventTimezoneSelectProps) => {
  const t = useTranslation();
  const options = useMemo(() => getTimezoneOptions(), []);

  return (
    <Combobox
      items={options as readonly string[]}
      value={value || null}
      disabled={disabled}
      onValueChange={(next) => {
        onValueChange(typeof next === "string" ? next : "");
      }}
    >
      <ComboboxInput
        id={id}
        size="sm"
        showClear
        placeholder={t("events.settings.general.identity.timezone.placeholder")}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
      >
        <InputGroupAddon align="inline-start">
          <ClockIcon aria-hidden="true" className="text-text-3" />
        </InputGroupAddon>
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxEmpty>
          {t("events.settings.general.identity.timezone.empty")}
        </ComboboxEmpty>
        <ComboboxList>
          {(option: string) => (
            <ComboboxItem key={option} value={option}>
              {option}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};
