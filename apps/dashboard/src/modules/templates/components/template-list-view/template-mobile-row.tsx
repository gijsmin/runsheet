import { ChevronRightIcon } from "lucide-react";
import type { TemplateListRow } from "../types";
import { TemplateLastEditedCell } from "./template-last-edited-cell";
import { TemplateStatusBadge } from "./template-status-badge";
import { TemplateTypeBadge } from "./template-type-badge";
import { TemplateTypeTile } from "./template-type-tile";
import { TemplateUsedByCell } from "./template-used-by-cell";

/** Stacked mobile card for a template. The whole card is the tap target. */
export const TemplateMobileRow = ({
  row,
  onSelect,
}: {
  row: TemplateListRow;
  onSelect: (id: string) => void;
}) => (
  <button
    type="button"
    onClick={() => onSelect(row.id)}
    className="flex w-full items-start gap-3 border-border-1 border-b px-4 py-3 text-left hover:bg-hover"
  >
    <TemplateTypeTile type={row.type} size="md" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex flex-col">
        <span className="truncate font-medium text-sm text-text-1">
          {row.name}
        </span>
        {row.description ? (
          <span className="truncate text-text-3 text-xs">
            {row.description}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <TemplateStatusBadge status={row.status} variant="outline" />
        <TemplateTypeBadge type={row.type} />
      </div>
      <div className="flex items-center gap-3">
        <TemplateUsedByCell usedBy={row.usedBy} />
        <TemplateLastEditedCell value={row.updatedAt} />
      </div>
    </div>
    <ChevronRightIcon
      className="mt-0.5 size-4 shrink-0 text-text-3"
      aria-hidden="true"
    />
  </button>
);
