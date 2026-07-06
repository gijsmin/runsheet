import { ExternalLinkIcon, MapPinIcon } from "lucide-react";
import type { ResolvedLinkBlock } from "../../model";
import { AttachmentRow } from "./attachment-row";

export const LinkRow = ({ node }: { node: ResolvedLinkBlock }) => {
  const isMap = node.type === "map_link";
  const label = node.label ?? (isMap ? "View map" : node.href);
  if (isMap && label.toLowerCase().includes("site & travel map")) {
    return (
      <figure className="mt-1 flex flex-col gap-[9px]">
        <div
          className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-[10px] border border-[color:var(--tpl-border)] font-mono text-[11px] text-[color:var(--tpl-faint)] uppercase tracking-normal"
          style={{
            background:
              "repeating-linear-gradient(135deg, transparent 0 12px, rgba(0, 0, 0, 0.026) 12px 13px), #f4f3f0",
          }}
        >
          {label}
        </div>
      </figure>
    );
  }
  if (label.toLowerCase().endsWith(".pdf")) {
    return <AttachmentRow href={node.href} label={label} />;
  }
  const Icon = isMap ? MapPinIcon : ExternalLinkIcon;
  const icon = <Icon className="size-[15px] shrink-0" aria-hidden="true" />;
  return (
    <a
      href={node.href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex w-fit items-center gap-[7px] text-[15px] text-[color:var(--tpl-accent)] font-[550] no-underline"
    >
      {isMap ? icon : null}
      <span>{label}</span>
      {isMap ? null : icon}
    </a>
  );
};
