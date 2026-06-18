import { useTranslation } from "@runsheet/i18n";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { toggleGuestlistTargeting } from "../lib/item-row-targeting";
import type { CreateEventGuestlistRow, CreateEventItemRow } from "../types";

type GuestlistTargetControlProps = {
  guestlistRowIds: string[];
  guestlists: CreateEventGuestlistRow[];
  onChange: (patch: Partial<CreateEventItemRow>) => void;
};

const guestlistLabel = (guestlist: CreateEventGuestlistRow) =>
  guestlist.name.trim() || "—";

/** Guestlist-targeting multi-select popover — empty selection means "all guestlists". */
export const GuestlistTargetControl = ({
  guestlistRowIds,
  guestlists,
  onChange,
}: GuestlistTargetControlProps) => {
  const t = useTranslation();
  const hasSelection = guestlistRowIds.length > 0;
  const label = hasSelection
    ? guestlists
        .filter((guestlist) => guestlistRowIds.includes(guestlist.id))
        .map(guestlistLabel)
        .join(", ")
    : t("events.create.items.guestlists.allGuestlists");

  const toggle = (id: string) =>
    onChange(toggleGuestlistTargeting(guestlistRowIds, id));

  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("events.create.items.row.guestlistsAriaLabel")}
        className={cn(
          "inline-flex h-7 max-w-full items-center gap-2 rounded-md border border-transparent px-2 text-xs transition-colors",
          "hover:bg-hover hover:text-foreground",
          "data-[state=open]:border-primary data-[state=open]:bg-surface data-[state=open]:ring-2 data-[state=open]:ring-accent",
          hasSelection ? "text-brand-soft-fg" : "text-text-3",
        )}
      >
        <span className="truncate">{label}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-3 shrink-0 text-text-3"
        />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2">
        {guestlists.length === 0 ? (
          <p className="px-2 py-2 text-xs text-text-3">
            {t("events.create.items.guestlists.addGuestlistFirst")}
          </p>
        ) : (
          <div className="flex max-h-56 flex-col gap-0.5 overflow-auto">
            {guestlists.map((guestlist) => {
              const checked = guestlistRowIds.includes(guestlist.id);
              return (
                <button
                  key={guestlist.id}
                  type="button"
                  onClick={() => toggle(guestlist.id)}
                  className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-hover"
                >
                  <span className="truncate">{guestlistLabel(guestlist)}</span>
                  {checked ? (
                    <CheckIcon
                      aria-hidden="true"
                      className="size-3 text-primary"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
