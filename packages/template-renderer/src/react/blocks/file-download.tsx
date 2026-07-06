import type { ResolvedFileDownload } from "../../model";
import { AttachmentRow } from "./attachment-row";

export const FileDownload = ({ node }: { node: ResolvedFileDownload }) => (
  <AttachmentRow href={node.url} label={node.label ?? "Download"} />
);
