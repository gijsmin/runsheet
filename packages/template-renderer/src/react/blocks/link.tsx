import { ExternalLinkIcon } from "lucide-react";
import type { ResolvedLinkBlock } from "../../model";

export const LinkRow = ({ node }: { node: ResolvedLinkBlock }) => {
  const isMap = node.type === "map_link";
  const label = node.label ?? (isMap ? "View map" : node.href);
  if (isMap) {
    return (
      <a
        href={node.href}
        target="_blank"
        rel="noreferrer noopener"
        className="flex aspect-video w-full items-center justify-center rounded-lg border border-border bg-muted text-center no-underline transition-colors hover:border-primary/40"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, transparent 0 10px, rgb(0 0 0 / 0.025) 10px 11px)",
        }}
      >
        <span className="font-mono font-semibold text-muted-foreground/45 text-xs uppercase tracking-widest">
          {label}
        </span>
      </a>
    );
  }

  const icon = (
    <ExternalLinkIcon className="size-4 shrink-0" aria-hidden="true" />
  );
  return (
    <a
      href={node.href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex w-fit items-center gap-2 font-medium text-base text-primary no-underline"
    >
      <span>{label}</span>
      {icon}
    </a>
  );
};
