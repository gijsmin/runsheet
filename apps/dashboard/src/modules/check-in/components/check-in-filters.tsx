import { useTranslation } from "@runsheet/i18n";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { SearchIcon } from "lucide-react";
import type { Ref } from "react";

type Props = {
  q: string;
  onSearchChange: (value: string) => void;
  searchRef?: Ref<HTMLInputElement>;
};

/** Queue search input. */
export const CheckInFilters = ({ q, onSearchChange, searchRef }: Props) => {
  const t = useTranslation();
  return (
    <InputGroup>
      <InputGroupAddon align="inline-start">
        <SearchIcon aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        ref={searchRef}
        value={q}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={t("events.checkIn.search.placeholder")}
        aria-label={t("events.checkIn.search.placeholder")}
        className="text-[13.5px]"
      />
      <InputGroupAddon align="inline-end" className="hidden sm:flex">
        <Kbd>{t("events.checkIn.search.hint")}</Kbd>
      </InputGroupAddon>
    </InputGroup>
  );
};
