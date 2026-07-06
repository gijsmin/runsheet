import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import type { BlockCapabilities } from "@runsheet/validation";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  MoreHorizontalIcon,
  Trash2Icon,
} from "lucide-react";
import type { ReactNode } from "react";

export type BlockCardShellProps = {
  label: string;
  editableLabel?:
    | {
        value: string;
        placeholder: string;
        ariaLabel: string;
        onChange: (value: string) => void;
      }
    | undefined;
  /** A chip rendered next to the label (visibility). */
  badge?: ReactNode;
  /** Renders only the body inside the selectable card frame. */
  bare?: boolean;
  selected: boolean;
  readOnly: boolean;
  capabilities: BlockCapabilities;
  /** A drag handle rendered in the left gutter (editable, reorderable cards). */
  dragHandle?: ReactNode;
  onSelect: () => void;
  onMove?: ((direction: "up" | "down") => void) | undefined;
  onDuplicate?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  /** When set (mobile), the "…" opens this instead of the inline dropdown. */
  onOpenActions?: (() => void) | undefined;
  children?: ReactNode;
};

/**
 * The shared chrome for a top-level block card: selection ring, a left-gutter
 * drag handle (when reorderable), the label + a badge, a capability-gated "…"
 * actions menu, and the block body. Selecting is a click anywhere on the card.
 */
export const BlockCardShell = ({
  label,
  editableLabel,
  badge,
  bare = false,
  selected,
  readOnly,
  capabilities,
  dragHandle,
  onSelect,
  onMove,
  onDuplicate,
  onRemove,
  onOpenActions,
  children,
}: BlockCardShellProps) => {
  const t = useTranslation();
  const hasMenu =
    !readOnly &&
    (capabilities.movable ||
      capabilities.duplicateable ||
      capabilities.removable);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: selection is also reachable via the actions menu and inner controls.
    // biome-ignore lint/a11y/noStaticElementInteractions: a selectable card with interactive children (menu, drag handle) can't be a <button>.
    <div
      data-selected={selected}
      data-block-card=""
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      style={{
        // Cards mirror the live template style tokens so the canvas previews the
        // rendered page: content surface + text colour, card border + radius,
        // accent selection. Title/subtitle/handle inherit `--tpl-text` so chrome
        // stays readable on any content background (e.g. white on a dark card).
        background: "var(--tpl-content-bg)",
        color: "var(--tpl-text)",
        borderColor: selected ? "var(--tpl-accent)" : "var(--tpl-border)",
        borderRadius: "var(--tpl-card-radius)",
        boxShadow: selected ? "0 0 0 1px var(--tpl-accent)" : undefined,
      }}
      className={`group/card relative cursor-pointer border transition-colors ${
        bare ? "overflow-hidden" : ""
      }`}
    >
      {bare ? (
        <>
          <span className="sr-only">{label}</span>
          {children}
        </>
      ) : (
        <div className="flex items-start gap-2 px-3 py-2.5 sm:px-4 sm:py-4">
          {dragHandle ? (
            <div className="-ml-1 shrink-0 pt-0.5">{dragHandle}</div>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {editableLabel && !readOnly ? (
                <input
                  type="text"
                  value={editableLabel.value}
                  placeholder={editableLabel.placeholder}
                  aria-label={editableLabel.ariaLabel}
                  onChange={(event) =>
                    editableLabel.onChange(event.target.value)
                  }
                  onClick={(event) => event.stopPropagation()}
                  onFocus={onSelect}
                  className="-mx-1 min-w-0 flex-1 rounded bg-transparent px-1 font-medium text-base outline-none placeholder:text-text-4 focus:bg-background/40 focus:ring-1 focus:ring-[color:var(--tpl-accent)]"
                />
              ) : (
                <span className="truncate font-medium text-base">{label}</span>
              )}
              {badge}
            </div>
            {children ? <div className="mt-2 text-sm">{children}</div> : null}
          </div>
          {onOpenActions ? (
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={t("templates.editor.block.moreActions")}
              onClick={(event) => {
                event.stopPropagation();
                onOpenActions();
              }}
            >
              <MoreHorizontalIcon className="size-4" aria-hidden="true" />
            </Button>
          ) : hasMenu ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label={t("templates.editor.block.moreActions")}
                    onClick={(event) => event.stopPropagation()}
                  />
                }
              >
                <MoreHorizontalIcon className="size-4" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-44"
                onClick={(event) => event.stopPropagation()}
              >
                {capabilities.movable && onMove ? (
                  <>
                    <DropdownMenuItem onClick={() => onMove("up")}>
                      <ArrowUpIcon aria-hidden="true" />
                      {t("templates.editor.block.moveUp")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onMove("down")}>
                      <ArrowDownIcon aria-hidden="true" />
                      {t("templates.editor.block.moveDown")}
                    </DropdownMenuItem>
                  </>
                ) : null}
                {capabilities.duplicateable && onDuplicate ? (
                  <DropdownMenuItem onClick={onDuplicate}>
                    <CopyIcon aria-hidden="true" />
                    {t("templates.editor.block.duplicate")}
                  </DropdownMenuItem>
                ) : null}
                {capabilities.removable && onRemove ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={onRemove}>
                      <Trash2Icon aria-hidden="true" />
                      {t("templates.editor.block.delete")}
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      )}
    </div>
  );
};
