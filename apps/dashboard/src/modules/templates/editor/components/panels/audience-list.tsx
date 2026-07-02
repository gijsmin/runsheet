import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { cn } from "@runsheet/ui/lib/utils";
import type { ConditionalAttrs } from "@runsheet/validation";
import { CheckIcon, GlobeIcon, Sparkles } from "lucide-react";
import { type ReactNode, useState } from "react";
import { matchesTextSearch } from "@/lib/text-search";
import {
  buildGuestlistVisibility,
  guestlistDotColor,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";

/** A stable, vivid dot colour derived from a guestlist id (matches the v3 design's
 *  per-guestlist colour cues without needing colour data on the option). */
export const GuestlistDot = ({ seed }: { seed: string }) => (
  <span
    className="size-2.5 shrink-0 rounded-full"
    style={{ backgroundColor: guestlistDotColor(seed) }}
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
 * The audience option list — Everyone, the guestlists (multi-select with coloured
 * dots), and optionally the "Custom visibility…" link — with a search box once
 * the list is long. Shared by the desktop picker (inside its popover) and the
 * mobile visibility sheet (rendered inline). Writes back the guestlist rule (or
 * undefined = everyone); custom rules are edited via `onEditCustom`.
 */
export const AudienceList = ({
  value,
  guestlistOptions,
  onChange,
  onEditCustom,
  showCustomLink = true,
  onClose,
}: {
  value: ConditionalAttrs | undefined;
  guestlistOptions: ConditionValueOption[];
  onChange: (visibility: ConditionalAttrs | undefined) => void;
  onEditCustom: () => void;
  /** Include the inline "Custom visibility…" link (desktop popover). The mobile
   *  sheet hides it — it has a dedicated button below the summary. */
  showCustomLink?: boolean;
  /** Dismiss the surrounding popover after a terminal action (desktop only). */
  onClose?: () => void;
}) => {
  const t = useTranslation();
  const [query, setQuery] = useState("");
  const audience = readAudience(value);
  const selectedIds = audience.kind === "guestlists" ? audience.ids : [];

  const toggle = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((current) => current !== id)
      : [...selectedIds, id];
    onChange(buildGuestlistVisibility(next));
  };

  const filtered = guestlistOptions.filter((option) =>
    matchesTextSearch([option.label], query),
  );

  return (
    <div>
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
        <PickerRow
          selected={audience.kind === "everyone"}
          onClick={() => {
            onChange(undefined);
            onClose?.();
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
        {showCustomLink ? (
          <>
            <Separator className="my-1" />
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onEditCustom();
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-primary text-sm hover:bg-muted",
                audience.kind === "custom" && "font-medium",
              )}
            >
              <Sparkles className="size-4 shrink-0" aria-hidden="true" />
              {t("templates.editor.visibility.customEllipsis")}
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
};
