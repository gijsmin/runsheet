import type { BlockNode } from "@runsheet/validation";
import { LockIcon } from "lucide-react";
import type { TemplateUploadHandler } from "../../core/editor-state";
import type { EventHeaderPreviewData } from "../cards/system-block-preview";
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
  resolveImageUrl,
  eventHeaderPreview,
  uploadHandler,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: BlockNode;
  label: string;
  removable: boolean;
  readOnly: boolean;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  eventHeaderPreview?: EventHeaderPreviewData | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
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
        resolveImageUrl={resolveImageUrl}
        eventHeaderPreview={eventHeaderPreview}
        uploadHandler={uploadHandler}
        onChange={onChange}
      />
    </div>
  </EditorBottomSheet>
);
