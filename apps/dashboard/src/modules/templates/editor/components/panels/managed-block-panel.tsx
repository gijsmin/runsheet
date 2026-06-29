import type { BlockNode } from "@runsheet/validation";
import { ManagedBlockDetailsBody } from "./managed-block-details-body";

/**
 * Right panel for a selected system/managed block (event header, general
 * information, …). Explains that Runsheet fills it in; a few blocks expose a
 * small set of author-editable presentation options ("You can change …"). The
 * details body is shared with the mobile "View details" sheet.
 */
export const ManagedBlockPanel = ({
  node,
  label,
  removable,
  readOnly,
  onChange,
}: {
  node: BlockNode;
  label: string;
  removable: boolean;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => (
  <div className="flex h-full min-h-0 flex-col">
    <div className="shrink-0 border-border-1 border-b px-4 py-3">
      <span className="font-semibold text-sm text-text-1">{label}</span>
    </div>
    <div className="min-h-0 flex-1 divide-y divide-border-1 overflow-y-auto">
      <ManagedBlockDetailsBody
        node={node}
        label={label}
        removable={removable}
        readOnly={readOnly}
        onChange={onChange}
      />
    </div>
  </div>
);
