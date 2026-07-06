import { DownloadIcon, FileTextIcon } from "lucide-react";

export const AttachmentRow = ({
  href,
  label,
}: {
  href: string;
  label: string;
}) => (
  <a
    href={href}
    download
    target="_blank"
    rel="noreferrer noopener"
    className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-foreground no-underline"
  >
    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
      <FileTextIcon className="size-5" aria-hidden="true" />
    </span>
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="overflow-hidden text-ellipsis whitespace-nowrap font-medium text-foreground text-sm">
        {label}
      </span>
    </span>
    <DownloadIcon
      className="size-5 shrink-0 text-muted-foreground"
      aria-hidden="true"
    />
  </a>
);
