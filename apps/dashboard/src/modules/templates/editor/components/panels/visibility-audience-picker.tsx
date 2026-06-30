import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import type { ConditionalAttrs } from "@runsheet/validation";
import {
  ChevronDownIcon,
  GlobeIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { useState } from "react";
import {
  audienceNames,
  joinNames,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";
import { AudienceList, GuestlistDot } from "./audience-list";

/**
 * The simplified "Who should see this section?" control: a row showing the
 * current audience (globe for everyone, a coloured dot for guestlists, sliders
 * for a custom rule) plus a single chevron, opening the shared audience list of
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
        <AudienceList
          value={value}
          guestlistOptions={guestlistOptions}
          onChange={onChange}
          onEditCustom={onEditCustom}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
};
