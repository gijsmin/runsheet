import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PencilIcon, XIcon } from "lucide-react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";

/** One pending assignment in the multi-item assign draft (one item × one date). */
export type AssignmentDraftEntry = {
  id: string;
  item: AssignableItemOption;
  eventDateId: string | null;
  eventDateLabel: string | null;
  quantity: number;
};

/** Editable list of drafted assignments (each row: Edit / Remove). */
export const AssignmentDraftList = ({
  entries,
  onEdit,
  onRemove,
}: {
  entries: readonly AssignmentDraftEntry[];
  onEdit: (entry: AssignmentDraftEntry) => void;
  onRemove: (id: string) => void;
}) => {
  const t = useTranslation();
  if (entries.length === 0) return null;

  return (
    <ul className="flex flex-col gap-1.5">
      {entries.map((entry) => (
        <li
          key={entry.id}
          className="flex items-center gap-2.5 rounded-lg border border-border-2 bg-surface px-2.5 py-2"
        >
          <AssignedItemGlyph
            icon={entry.item.icon}
            color={entry.item.color}
            size={26}
          />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="shrink-0 text-text-2 text-sm tabular-nums">
                {entry.quantity}×
              </span>
              <span className="truncate font-medium text-foreground text-sm">
                {entry.item.name}
              </span>
              {entry.eventDateLabel ? (
                <>
                  <span className="shrink-0 text-text-4" aria-hidden>
                    ·
                  </span>
                  <span className="shrink-0 text-text-2 text-sm">
                    {entry.eventDateLabel}
                  </span>
                </>
              ) : null}
            </div>
            {entry.item.category ? (
              <div className="truncate text-[11px] text-text-3">
                {entry.item.category}
              </div>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onEdit(entry)}
            aria-label={t("attendees.items.draftEdit")}
            className="size-6 text-text-3 hover:text-foreground"
          >
            <PencilIcon className="size-3.5" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onRemove(entry.id)}
            aria-label={t("attendees.items.draftRemove")}
            className="size-6 text-text-3 hover:text-foreground"
          >
            <XIcon className="size-3.5" aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
};
