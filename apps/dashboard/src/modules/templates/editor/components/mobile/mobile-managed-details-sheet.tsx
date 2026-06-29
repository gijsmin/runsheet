import type { BlockNode } from "@runsheet/validation";
import { LockIcon } from "lucide-react";
import { ManagedBlockDetailsBody } from "../panels/managed-block-details-body";
import { EditorBottomSheet } from "./editor-bottom-sheet";

/** Mobile "View details" sheet for a system/managed block (no delete). */
export const MobileManagedDetailsSheet = ({
  open,
  onOpenChange,
  node,
  label,
  removable,
  readOnly,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: BlockNode;
  label: string;
  removable: boolean;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => (
  <EditorBottomSheet
    open={open}
    onOpenChange={onOpenChange}
    title={label}
    icon={<LockIcon className="size-4" aria-hidden="true" />}
  >
    <div className="divide-y divide-border-1">
      <ManagedBlockDetailsBody
        node={node}
        label={label}
        removable={removable}
        readOnly={readOnly}
        onChange={onChange}
      />
    </div>
  </EditorBottomSheet>
);
