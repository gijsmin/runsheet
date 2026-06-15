import { useTranslation } from "@runsheet/i18n";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { ShieldIcon } from "lucide-react";
import { useState } from "react";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";

/**
 * Internal-note composer. Compact by default with a "team only" label; expands
 * on focus or once it has content and reveals the workspace-only helper. Enter
 * inserts a newline and never submits (the keydown is kept from bubbling).
 */
export const CreateAttendeeInternalNoteSection = ({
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
    <section className="w-full min-w-0">
      <BlockHeader
        title={t("attendees.create.noteTitle")}
        action={
          <span className="flex items-center gap-1.5 text-or text-text-3">
            <ShieldIcon className="size-3 shrink-0" aria-hidden="true" />
            {t("attendees.create.teamOnly")}
          </span>
        }
      />
      <Surface>
        <div className="p-3.5">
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
            className="resize-none bg-surface text-sm"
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
        </div>
      </Surface>
    </section>
  );
};
