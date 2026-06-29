import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { hashSeed } from "@runsheet/ui/lib/seed";
import { cn } from "@runsheet/ui/lib/utils";
import type { ConditionalAttrs } from "@runsheet/validation";
import {
  CheckIcon,
  ChevronDownIcon,
  GlobeIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import {
  audienceNames,
  buildGuestlistVisibility,
  joinNames,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";

/** A stable, vivid dot colour derived from a guestlist id (matches the v2 design's
 *  per-guestlist colour cues without needing colour data on the option). */
const GuestlistDot = ({ seed }: { seed: string }) => (
  <span
    className="size-2.5 shrink-0 rounded-full"
    style={{ backgroundColor: `oklch(0.65 0.2 ${hashSeed(seed) % 360})` }}
    aria-hidden="true"
  />
);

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
    className={cn(
      "flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted",
      selected && "bg-muted",
    )}
  >
    <span className="flex min-w-0 items-center gap-2">{children}</span>
    {selected ? (
      <CheckIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
    ) : null}
  </button>
);

/**
 * The simplified "Who should see this section?" control: a row showing the
 * current audience (globe for everyone, a coloured dot for guestlists, sliders
 * for a custom rule) plus a single chevron, opening a searchable list of
 * Everyone / guestlists / the custom-visibility link. Writes back the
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
  const [query, setQuery] = useState("");
  const audience = readAudience(value);
  const selectedIds = audience.kind === "guestlists" ? audience.ids : [];

  const summary =
    audience.kind === "everyone"
      ? t("templates.editor.visibility.everyone")
      : audience.kind === "custom"
        ? t("templates.editor.visibility.custom")
        : joinNames(audienceNames(selectedIds, guestlistOptions));

  const leading =
    audience.kind === "everyone" ? (
      <GlobeIcon className="size-4 shrink-0 text-text-3" aria-hidden="true" />
    ) : audience.kind === "custom" ? (
      <SlidersHorizontalIcon
        className="size-4 shrink-0 text-text-3"
        aria-hidden="true"
      />
    ) : (
      <GuestlistDot seed={selectedIds[0] ?? ""} />
    );

  const toggle = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((current) => current !== id)
      : [...selectedIds, id];
    onChange(buildGuestlistVisibility(next));
  };

  const filtered = guestlistOptions.filter((option) =>
    option.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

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
        <span className="flex min-w-0 items-center gap-2">
          {leading}
          <span className="truncate">{summary}</span>
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-text-4" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={t("templates.editor.visibility.who")}
        className="w-[var(--anchor-width)] min-w-72 p-0"
      >
        {guestlistOptions.length > 5 ? (
          <div className="border-border-1 border-b p-2">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("templates.editor.visibility.searchAudiences")}
              aria-label={t("templates.editor.visibility.searchAudiences")}
              className="h-8"
            />
          </div>
        ) : null}
        <div className="max-h-72 overflow-y-auto p-1">
          <p className="px-2 py-1 text-[11px] text-text-4">
            {t("templates.editor.visibility.selectAudiences")}
          </p>
          <PickerRow
            selected={audience.kind === "everyone"}
            onClick={() => {
              onChange(undefined);
              setOpen(false);
            }}
          >
            <GlobeIcon
              className="size-4 shrink-0 text-text-3"
              aria-hidden="true"
            />
            <span className="flex min-w-0 flex-col">
              <span className="truncate">
                {t("templates.editor.visibility.everyone")}
              </span>
              <span className="truncate text-[11px] text-text-4">
                {t("templates.editor.visibility.everyoneSubtitle")}
              </span>
            </span>
          </PickerRow>
          {filtered.length > 0 ? (
            <>
              <Separator className="my-1" />
              <p className="px-2 py-1 font-medium text-[11px] text-text-4 uppercase tracking-wide">
                {t("templates.editor.visibility.guestlists")}
              </p>
              {filtered.map((option) => (
                <PickerRow
                  key={option.value}
                  selected={selectedIds.includes(option.value)}
                  onClick={() => toggle(option.value)}
                >
                  <GuestlistDot seed={option.value} />
                  <span className="truncate">{option.label}</span>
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
        </div>
      </PopoverContent>
    </Popover>
  );
};
