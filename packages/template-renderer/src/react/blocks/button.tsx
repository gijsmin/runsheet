import { DownloadIcon } from "lucide-react";
import type { ResolvedButton } from "../../model";
import { buttonPresentation } from "../../presentation";
import { cx } from "../cx";

const inlineLinkClass = "text-primary underline underline-offset-2";

export const ButtonBlock = ({ node }: { node: ResolvedButton }) => {
  if (node.style === "link") {
    return node.href ? (
      <a
        href={node.href}
        className={inlineLinkClass}
        target="_blank"
        rel="noreferrer noopener"
      >
        {node.label}
      </a>
    ) : (
      <span className={inlineLinkClass}>{node.label}</span>
    );
  }

  const presentation = buttonPresentation(node);
  const icon =
    presentation.variant === "solid" &&
    node.label.toLowerCase().includes("download") ? (
      <DownloadIcon className="size-4" aria-hidden="true" />
    ) : null;
  const className = cx(
    "inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-transparent px-5 font-medium text-base leading-none no-underline transition-colors duration-100 md:w-auto",
    presentation.full && "md:w-full",
  );

  return node.href ? (
    <a
      href={node.href}
      className={className}
      style={presentation.fill}
      target="_blank"
      rel="noreferrer noopener"
    >
      {icon}
      {node.label}
    </a>
  ) : (
    <button
      type="button"
      disabled
      className={cx(className, "cursor-not-allowed opacity-60")}
      style={presentation.fill}
    >
      {icon}
      {node.label}
    </button>
  );
};
