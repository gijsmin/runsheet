import { DownloadIcon } from "lucide-react";
import type { ResolvedButton } from "../../model";
import { buttonPresentation } from "../../presentation";
import { cx } from "../cx";

const inlineLinkClass =
  "text-[color:var(--tpl-accent)] underline underline-offset-2";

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
      <DownloadIcon className="size-[18px]" aria-hidden="true" />
    ) : null;
  const className = cx(
    "inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-transparent px-[18px] text-[15px] font-[550] leading-none no-underline transition-[background,border-color] duration-100 min-[781px]:w-auto",
    presentation.full && "min-[781px]:w-full",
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
