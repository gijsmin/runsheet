import { Input } from "@runsheet/ui/components/ui/input";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { SearchIcon } from "lucide-react";

type SearchFieldProps = {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
};

/** Renders the attendee toolbar search input with the keyboard hint. */
export const SearchField = ({
  value,
  placeholder,
  onChange,
}: SearchFieldProps) => (
  <div className="relative min-w-[12rem] flex-1 basis-full sm:basis-auto">
    <SearchIcon
      className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-3.5 text-text-3"
      aria-hidden="true"
    />
    <Input
      type="search"
      value={value}
      placeholder={placeholder}
      aria-label={placeholder}
      className="h-8 bg-surface-2 pr-9 pl-8 text-xs"
      onChange={(event) => onChange(event.currentTarget.value)}
    />
    <Kbd className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-2 hidden sm:flex">
      /
    </Kbd>
  </div>
);
