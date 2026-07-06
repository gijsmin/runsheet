import { useTranslation } from "@runsheet/i18n";
import type { BlockNode } from "@runsheet/validation";
import type { TemplateUploadHandler } from "../../core/editor-state";
import { managedPanelSubtitleKey } from "../cards/managed-placeholder";
import type { EventHeaderPreviewData } from "../cards/system-block-preview";
import { ManagedBlockDetailsBody } from "./managed-block-details-body";

/**
 * Right panel for a selected required system block (event header, general
 * information). A REQUIRED eyebrow + title + subtitle, then the shared details
 * body (what it shows, the editable presentation options, arrange, and the
 * can't-be-removed note). The body is shared with the mobile details sheet.
 */
export const ManagedBlockPanel = ({
  node,
  label,
  removable,
  movable,
  readOnly,
  resolveImageUrl,
  eventHeaderPreview,
  uploadHandler,
  onChange,
  onMove,
}: {
  node: BlockNode;
  label: string;
  removable: boolean;
  movable: boolean;
  readOnly: boolean;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  eventHeaderPreview?: EventHeaderPreviewData | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  onChange: (node: BlockNode) => void;
  onMove: (direction: "up" | "down") => void;
}) => {
  const t = useTranslation();
  const subtitleKey = managedPanelSubtitleKey(node.type);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-border-1 border-b px-4 py-3">
        <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
          {t("templates.editor.managed.required")}
        </p>
        <span className="block font-semibold text-sm text-text-1">{label}</span>
        {subtitleKey ? (
          <p className="mt-0.5 text-text-3 text-xs">{t(subtitleKey)}</p>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border-1 overflow-y-auto">
        <ManagedBlockDetailsBody
          node={node}
          label={label}
          removable={removable}
          movable={movable}
          readOnly={readOnly}
          resolveImageUrl={resolveImageUrl}
          eventHeaderPreview={eventHeaderPreview}
          uploadHandler={uploadHandler}
          onChange={onChange}
          onMove={onMove}
        />
      </div>
    </div>
  );
};
