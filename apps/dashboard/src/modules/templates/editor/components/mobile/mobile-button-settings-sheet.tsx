import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { BlockNode, ButtonNode } from "@runsheet/validation";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon } from "lucide-react";
import { ActionButtonSettingsBody } from "../panels/action-button-settings-body";
import { EditorBottomSheet } from "./editor-bottom-sheet";

/**
 * Mobile button-settings sheet — the shared action-button settings body plus
 * move up/down (the action stays server-managed; the button can't be removed).
 */
export const MobileButtonSettingsSheet = ({
  open,
  onOpenChange,
  node,
  label,
  accentDefault,
  readOnly,
  movable,
  onChange,
  onMove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: ButtonNode;
  label: string;
  accentDefault: string;
  readOnly: boolean;
  movable: boolean;
  onChange: (node: BlockNode) => void;
  onMove: (direction: "up" | "down") => void;
}) => {
  const t = useTranslation();
  return (
    <EditorBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={label}
      subtitle={t("templates.editor.mobile.requiredAction")}
      icon={<CheckIcon className="size-4" aria-hidden="true" />}
    >
      <div className="divide-y divide-border-1">
        <ActionButtonSettingsBody
          node={node}
          accentDefault={accentDefault}
          readOnly={readOnly}
          onChange={onChange}
        />
        {movable && !readOnly ? (
          <section className="space-y-3 px-4 py-3">
            <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
              {t("templates.editor.section.arrange")}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onMove("up")}
              >
                <ArrowUpIcon className="size-4" data-icon="inline-start" />
                {t("templates.editor.block.moveUp")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onMove("down")}
              >
                <ArrowDownIcon className="size-4" data-icon="inline-start" />
                {t("templates.editor.block.moveDown")}
              </Button>
            </div>
          </section>
        ) : null}
      </div>
    </EditorBottomSheet>
  );
};
