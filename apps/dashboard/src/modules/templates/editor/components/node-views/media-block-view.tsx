import { cn } from "@runsheet/ui/lib/utils";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { FileDownIcon, type LucideIcon, MapPinIcon } from "lucide-react";
import { useTemplatesEditorContext } from "../../core/editor-context";
import { str } from "../../lib/node-attrs";

type MediaConfig = {
  icon: LucideIcon;
  placeholderKey:
    | "imagePlaceholder"
    | "fileDownloadPlaceholder"
    | "mapLinkPlaceholder";
};

/**
 * Reference placeholder for media blocks that store only a `fileId`/`href` and
 * never resolve to a preview here (file download, map link). The image block has
 * its own view that resolves a signed preview URL.
 */
const mediaBlockView = ({ icon: Icon, placeholderKey }: MediaConfig) =>
  function MediaBlockView({ node, selected }: NodeViewProps) {
    const { badges } = useTemplatesEditorContext();
    const detail =
      str(node.attrs.alt) || str(node.attrs.label) || str(node.attrs.fileId);
    return (
      <NodeViewWrapper
        className={cn(
          "my-2 flex items-center gap-2 rounded-lg border border-dashed bg-surface px-3 py-2 text-sm",
          selected && "ring-2 ring-ring/50",
        )}
        style={{ borderColor: "var(--tpl-border)" }}
        contentEditable={false}
      >
        <Icon
          className="size-4 shrink-0"
          style={{ color: "var(--tpl-muted)" }}
          aria-hidden="true"
        />
        <span className="font-medium">{badges[placeholderKey]}</span>
        {detail ? (
          <span
            className="truncate text-xs"
            style={{ color: "var(--tpl-muted)" }}
          >
            {detail}
          </span>
        ) : null}
      </NodeViewWrapper>
    );
  };

export const FileDownloadBlockView = mediaBlockView({
  icon: FileDownIcon,
  placeholderKey: "fileDownloadPlaceholder",
});
export const MapLinkBlockView = mediaBlockView({
  icon: MapPinIcon,
  placeholderKey: "mapLinkPlaceholder",
});
