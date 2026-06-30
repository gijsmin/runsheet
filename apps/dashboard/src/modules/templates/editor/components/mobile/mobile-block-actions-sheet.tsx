import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { cn } from "@runsheet/ui/lib/utils";
import type { BlockCapabilities, SectionNode } from "@runsheet/validation";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  EyeIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  audienceNames,
  joinNames,
  readAudience,
} from "../../lib/section-visibility";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";
import { EditorBottomSheet } from "./editor-bottom-sheet";

const ActionRow = ({
  icon,
  label,
  onClick,
  right,
  destructive,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  right?: ReactNode;
  destructive?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted",
      destructive ? "text-destructive" : "text-text-1",
    )}
  >
    <span className={cn("shrink-0", destructive ? "" : "text-text-3")}>
      {icon}
    </span>
    <span className="flex-1">{label}</span>
    {right}
  </button>
);

/**
 * Mobile actions sheet for an editable section (the card "…"): edit, visibility
 * (with the current audience chip), reorder, duplicate, delete. Edit/Visibility
 * open their own sheets; the rest dispatch document operations.
 */
export const MobileBlockActionsSheet = ({
  open,
  onOpenChange,
  node,
  label,
  subtitle,
  capabilities,
  supportsVisibility,
  guestlistOptions,
  onEdit,
  onVisibility,
  onMove,
  onDuplicate,
  onRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: SectionNode;
  label: string;
  /** Surface-specific descriptor (e.g. "Briefing section" / "Email section"). */
  subtitle: string;
  capabilities: BlockCapabilities;
  supportsVisibility: boolean;
  guestlistOptions: ConditionValueOption[];
  onEdit: () => void;
  onVisibility: () => void;
  onMove: (direction: "up" | "down") => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) => {
  const t = useTranslation();
  const audience = readAudience(node.attrs.visibility);
  const chipLabel =
    audience.kind === "guestlists"
      ? joinNames(audienceNames(audience.ids, guestlistOptions))
      : audience.kind === "custom"
        ? t("templates.editor.visibility.custom")
        : null;

  return (
    <EditorBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={label}
      subtitle={subtitle}
    >
      <div className="py-1">
        <ActionRow
          icon={<PencilIcon className="size-4" aria-hidden="true" />}
          label={t("templates.editor.mobile.editSection")}
          onClick={onEdit}
        />
        {supportsVisibility ? (
          <ActionRow
            icon={<EyeIcon className="size-4" aria-hidden="true" />}
            label={t("templates.editor.mobile.visibility")}
            onClick={onVisibility}
            right={
              chipLabel ? (
                <Badge variant="outline" className="gap-1 text-text-3">
                  <EyeIcon className="size-3" aria-hidden="true" />
                  {chipLabel}
                </Badge>
              ) : undefined
            }
          />
        ) : null}
        {capabilities.movable ? (
          <>
            <ActionRow
              icon={<ArrowUpIcon className="size-4" aria-hidden="true" />}
              label={t("templates.editor.block.moveUp")}
              onClick={() => onMove("up")}
            />
            <ActionRow
              icon={<ArrowDownIcon className="size-4" aria-hidden="true" />}
              label={t("templates.editor.block.moveDown")}
              onClick={() => onMove("down")}
            />
          </>
        ) : null}
        {capabilities.duplicateable ? (
          <ActionRow
            icon={<CopyIcon className="size-4" aria-hidden="true" />}
            label={t("templates.editor.section.duplicate")}
            onClick={onDuplicate}
          />
        ) : null}
        {capabilities.removable ? (
          <>
            <Separator className="my-1" />
            <ActionRow
              icon={<Trash2Icon className="size-4" aria-hidden="true" />}
              label={t("templates.editor.section.delete")}
              onClick={onRemove}
              destructive
            />
          </>
        ) : null}
      </div>
    </EditorBottomSheet>
  );
};
