import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { cn } from "@runsheet/ui/lib/utils";
import type { ConditionalAttrs } from "@runsheet/validation";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  audienceNames,
  buildGuestlistVisibility,
  joinNames,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";

const PickerRow = ({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
  >
    <span className="truncate">{children}</span>
    {selected ? (
      <CheckIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
    ) : null}
  </button>
);

/**
 * The simplified "Who should see this section?" control: Everyone, one or more
 * guestlists, or a link into the custom-visibility dialog. Writes back the
 * `guestlist.id` rule (or undefined = everyone); custom rules are read-only here
 * and edited in the dialog.
 */
export const VisibilityAudiencePicker = ({
  value,
  guestlistOptions,
  readOnly,
  onChange,
  onEditCustom,
}: {
  value: ConditionalAttrs | undefined;
  guestlistOptions: ConditionValueOption[];
  readOnly: boolean;
  onChange: (visibility: ConditionalAttrs | undefined) => void;
  onEditCustom: () => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const audience = readAudience(value);
  const selectedIds = audience.kind === "guestlists" ? audience.ids : [];

  const summary =
    audience.kind === "everyone"
      ? t("templates.editor.visibility.everyone")
      : audience.kind === "custom"
        ? t("templates.editor.visibility.custom")
        : joinNames(audienceNames(selectedIds, guestlistOptions));

  const toggle = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((value) => value !== id)
      : [...selectedIds, id];
    onChange(buildGuestlistVisibility(next));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            disabled={readOnly}
            className="w-full justify-between font-normal"
          />
        }
      >
        <span className="truncate">{summary}</span>
        <ChevronsUpDownIcon className="size-4 shrink-0 text-text-4" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--anchor-width)] min-w-64 p-1"
      >
        <PickerRow
          selected={audience.kind === "everyone"}
          onClick={() => {
            onChange(undefined);
            setOpen(false);
          }}
        >
          {t("templates.editor.visibility.everyone")}
        </PickerRow>
        {guestlistOptions.length > 0 ? (
          <>
            <Separator className="my-1" />
            <p className="px-2 py-1 font-medium text-[11px] text-text-4 uppercase tracking-wide">
              {t("templates.editor.visibility.guestlists")}
            </p>
            {guestlistOptions.map((option) => (
              <PickerRow
                key={option.value}
                selected={selectedIds.includes(option.value)}
                onClick={() => toggle(option.value)}
              >
                {option.label}
              </PickerRow>
            ))}
          </>
        ) : null}
        <Separator className="my-1" />
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onEditCustom();
          }}
          className={cn(
            "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-primary text-sm hover:bg-muted",
            audience.kind === "custom" && "font-medium",
          )}
        >
          <SlidersHorizontalIcon
            className="size-4 shrink-0"
            aria-hidden="true"
          />
          {t("templates.editor.visibility.editCustom")}
        </button>
      </PopoverContent>
    </Popover>
  );
};
