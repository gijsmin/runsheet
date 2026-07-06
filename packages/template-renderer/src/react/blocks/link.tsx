import { ExternalLinkIcon, MapPinIcon } from "lucide-react";
import type { ResolvedLinkBlock } from "../../model";

export const LinkRow = ({ node }: { node: ResolvedLinkBlock }) => {
  const isMap = node.type === "map_link";
  const label = node.label ?? (isMap ? "View map" : node.href);
  const Icon = isMap ? MapPinIcon : ExternalLinkIcon;
  const icon = <Icon className="size-4 shrink-0" aria-hidden="true" />;
  return (
    <a
      href={node.href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex w-fit items-center gap-2 font-medium text-base text-primary no-underline"
    >
      {isMap ? icon : null}
      <span>{label}</span>
      {isMap ? null : icon}
    </a>
  );
};
