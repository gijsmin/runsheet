import type { ResolvedFileDownload } from "../../model";
import { fileDownloadMetadataLabel } from "../../presentation";
import { AttachmentRow } from "./attachment-row";

export const FileDownload = ({ node }: { node: ResolvedFileDownload }) => {
  const label = node.label ?? node.name ?? "Download";
  return (
    <AttachmentRow
      href={node.url}
      label={label}
      metadata={fileDownloadMetadataLabel(node)}
    />
  );
};
