import type { BlockNode, ButtonNode } from "@runsheet/validation";
import { ActionButtonSettingsBody } from "./action-button-settings-body";

/**
 * Right panel for the selected required action button (attendee email
 * confirmation button). The presentation — label, alignment, width, variant,
 * accent — is editable; the action/destination is server-managed (locked) and
 * the button can't be removed. The settings body is shared with the mobile
 * button-settings sheet.
 */
export const ActionButtonPanel = ({
  node,
  label,
  accentDefault,
  readOnly,
  onChange,
}: {
  node: ButtonNode;
  label: string;
  accentDefault: string;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => (
  <div className="flex h-full min-h-0 flex-col">
    <div className="shrink-0 border-border-1 border-b px-4 py-3">
      <span className="font-semibold text-sm text-text-1">{label}</span>
    </div>
    <div className="min-h-0 flex-1 divide-y divide-border-1 overflow-y-auto">
      <ActionButtonSettingsBody
        node={node}
        accentDefault={accentDefault}
        readOnly={readOnly}
        onChange={onChange}
      />
    </div>
  </div>
);
