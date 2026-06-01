import { useTranslation } from "@runsheet/i18n";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronLeftIcon } from "lucide-react";
import type { CSSProperties } from "react";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemGlyph } from "@/modules/items/components/item-glyph";
import { ItemMoreActionsMenu } from "@/modules/items/components/item-more-actions-menu";
import { ItemStatusBadge } from "@/modules/items/components/item-status-badge";
import type {
  ItemCategory,
  ItemDetailMode,
  ItemIconKey,
} from "@/modules/items/components/types";
import { categoryLabel } from "@/modules/items/lib/item-labels";

type ItemEditorHeaderProps = {
  item: ItemRecord | null;
  draftName: string;
  draftColor: string;
  draftIcon: ItemIconKey;
  draftCategory: ItemCategory;
  summary: string;
  mode: ItemDetailMode;
  canArchive: boolean;
  canRestore: boolean;
  onArchive: () => void;
  onRestore: () => void;
  onCloseEditor: () => void;
};

/** Top header for the item editor canvas: mobile back link, swatch + name +
 *  status, category + summary line, and the overflow actions menu. */
export const ItemEditorHeader = ({
  item,
  draftName,
  draftColor,
  draftIcon,
  draftCategory,
  summary,
  mode,
  canArchive,
  canRestore,
  onArchive,
  onRestore,
  onCloseEditor,
}: ItemEditorHeaderProps) => {
  const t = useTranslation();
  const name =
    draftName.trim() ||
    (mode.kind === "create"
      ? t("items.detail.newTitle")
      : t("items.detail.titleFallback"));
  const swatchStyle: CSSProperties & { "--it-color": string } = {
    "--it-color": draftColor,
    backgroundColor:
      "color-mix(in oklab, var(--it-color) 12%, var(--surface-2))",
    borderColor: "color-mix(in oklab, var(--it-color) 20%, var(--border-2))",
  };

  return (
    <div data-component="ItemEditorHeader" className="shrink-0">
      <div className="flex h-11 items-center border-border-1 border-b bg-canvas px-3 lg:hidden">
        <button
          type="button"
          onClick={onCloseEditor}
          className="flex items-center gap-1 rounded-md px-2 py-1.5 font-medium text-sm text-text-2 transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
          {t("items.actions.backToItems")}
        </button>
      </div>
      <div className="flex min-h-[4.5rem] items-center gap-3 border-border-1 border-b px-5 py-4">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-lg border"
          style={swatchStyle}
          aria-hidden="true"
        >
          <ItemGlyph
            icon={draftIcon}
            className="size-5 text-[var(--it-color)]"
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-semibold text-foreground text-sm">
              {name}
            </h2>
            {item ? <ItemStatusBadge status={item.status} /> : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-text-3 text-xs">
            <Badge
              variant="outline"
              className={cn(
                "rounded-md px-1.5 py-0 font-medium text-or leading-none",
                categoryToneClassName(draftCategory),
              )}
            >
              {categoryLabel(draftCategory, t)}
            </Badge>
            <span className="text-text-4" aria-hidden="true">
              {"·"}
            </span>
            <span className="min-w-0 truncate">{summary}</span>
          </div>
        </div>

        {item ? (
          <ItemMoreActionsMenu
            itemName={name}
            status={item.status}
            canArchive={canArchive}
            canRestore={canRestore}
            onArchive={onArchive}
            onRestore={onRestore}
          />
        ) : null}

        <WorkspaceCloseButton
          onClick={onCloseEditor}
          label={t("items.actions.backToItems")}
          className="hidden lg:inline-flex"
        />
      </div>
    </div>
  );
};

const categoryToneClassName = (category: ItemCategory): string => {
  switch (category) {
    case "ACCESS":
      return "border-[#5347A8]/20 bg-[#EFEBFB] text-[#5347A8]";
    case "VOUCHER":
      return "border-[#95590A]/20 bg-[#FDF1E0] text-[#95590A]";
    case "LOGISTICS":
      return "border-[#1E5C7E]/20 bg-[#E4F1F8] text-[#1E5C7E]";
    case "EQUIPMENT":
      return "border-[#475567]/20 bg-[#ECEFF2] text-[#475567]";
    case "MERCH":
      return "border-[#9C2B49]/20 bg-[#FBE9EE] text-[#9C2B49]";
    default:
      return "border-border-2 bg-surface-3 text-text-2";
  }
};
