import { useTranslation } from "@runsheet/i18n";
import type { BlockNode, ButtonNode } from "@runsheet/validation";
import { ActionButtonSettingsBody } from "../panels/action-button-settings-body";
import { EditorBottomSheet } from "./editor-bottom-sheet";

/**
 * Mobile button-settings sheet — the shared action-button settings body. The
 * action stays server-managed and the button can't be removed; reordering is via
 * the card's drag handle (no arrange controls here, matching the desktop panel
 * and the v3 design).
 */
export const MobileButtonSettingsSheet = ({
  open,
  onOpenChange,
  node,
  label,
  accentDefault,
  readOnly,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: ButtonNode;
  label: string;
  accentDefault: string;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  return (
    <EditorBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={label}
      subtitle={t("templates.editor.mobile.requiredAction")}
    >
      <div className="divide-y divide-border-1">
        <ActionButtonSettingsBody
          node={node}
          accentDefault={accentDefault}
          readOnly={readOnly}
          compact
          onChange={onChange}
        />
      </div>
    </EditorBottomSheet>
  );
};
