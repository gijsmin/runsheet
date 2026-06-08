import { useTranslation } from "@runsheet/i18n";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import { ShieldIcon } from "lucide-react";
import { useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";

/**
 * Internal-note composer. Compact by default with a subtle "Visible to your team
 * only" label in the section row; on focus or once it has content it expands to
 * a taller textarea and reveals the workspace-only helper sentence (design
 * `add-note.png`). Enter inserts a newline and never submits the pane (the
 * keydown is kept from bubbling to any parent submit handler).
 */
export const CreatePaneNoteSection = ({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) => {
  const t = useTranslation();
  const [focused, setFocused] = useState(false);
  const expanded = focused || value.trim().length > 0;

  return (
    <DrawerSection
      title={t("attendees.create.noteTitle")}
      action={
        <span className="flex items-center gap-1.5 text-or text-text-3">
          <ShieldIcon className="size-3 shrink-0" aria-hidden="true" />
          {t("attendees.remarks.visibleToTeam")}
        </span>
      }
    >
      <Textarea
        value={value}
        disabled={disabled}
        rows={expanded ? 3 : 1}
        placeholder={
          expanded
            ? t("attendees.create.noteExpandedPlaceholder")
            : t("attendees.create.notePlaceholder")
        }
        aria-label={t("attendees.create.noteTitle")}
        className={cn(
          "resize-none bg-surface text-sm transition-[min-height]",
          expanded ? "min-h-[112px]" : "min-h-10",
        )}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.stopPropagation();
        }}
      />
      {expanded ? (
        <p className="mt-2 flex items-center gap-1.5 text-text-3 text-xs">
          <ShieldIcon className="size-3 shrink-0" aria-hidden="true" />
          {t("attendees.create.noteHelper")}
        </p>
      ) : null}
    </DrawerSection>
  );
};
