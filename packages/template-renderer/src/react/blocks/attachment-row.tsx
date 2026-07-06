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
    className="flex items-center gap-[13px] rounded-[10px] border border-[color:var(--tpl-border)] bg-white px-[15px] py-[13px] text-[color:var(--tpl-text)] no-underline"
  >
    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[color-mix(in_srgb,var(--tpl-accent)_9%,#fff)] text-[color:var(--tpl-accent)]">
      <FileTextIcon className="size-[19px]" aria-hidden="true" />
    </span>
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[14px] text-[color:var(--tpl-text)] font-[550]">
        {label}
      </span>
      <span className="mt-0.5 font-mono text-[11px] text-[color:var(--tpl-faint)] uppercase tracking-normal">
        PDF · 1.2 MB
      </span>
    </span>
    <DownloadIcon
      className="size-[19px] shrink-0 text-[color:var(--tpl-muted)]"
      aria-hidden="true"
    />
  </a>
);
