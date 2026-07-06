import type {
  ResolvedBlockNode,
  ResolvedTextNode,
  TemplateRenderModel,
  TemplateRenderStyle,
} from "@runsheet/template-renderer";
import { imagePresentation } from "@runsheet/template-renderer";
import { cn } from "@runsheet/ui/lib/utils";
import { type CSSProperties, Fragment, type ReactNode } from "react";

/**
 * Minimal renderer for the resolved `TemplateRenderModel` (preview only). It
 * consumes the SAME model the external briefing page renders, applying the
 * template's style as inline `--tpl-*` variables. This is a compact preview
 * surface, not the final external visual — see Phase 3A notes.
 */

const renderText = (node: ResolvedTextNode, key: number): ReactNode => {
  let content: ReactNode = node.text;
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") content = <strong>{content}</strong>;
    else if (mark.type === "italic") content = <em>{content}</em>;
    else if (mark.type === "underline") content = <u>{content}</u>;
    else if (mark.type === "link")
      content = (
        <a
          href={mark.href}
          rel="noreferrer"
          target="_blank"
          className="underline"
          style={{ color: "var(--tpl-accent)" }}
        >
          {content}
        </a>
      );
  }
  return <Fragment key={key}>{content}</Fragment>;
};

const Inline = ({ nodes }: { nodes: ResolvedTextNode[] }) => (
  <>{nodes.map((node, index) => renderText(node, index))}</>
);

const PreviewBlock = ({
  block,
  isFirst,
}: {
  block: ResolvedBlockNode;
  isFirst: boolean;
}): ReactNode => {
  switch (block.type) {
    case "heading":
      return block.level === 2 ? (
        <h2 className="font-semibold text-xl">
          <Inline nodes={block.content} />
        </h2>
      ) : (
        <h3 className="font-semibold text-base">
          <Inline nodes={block.content} />
        </h3>
      );
    case "paragraph":
      return (
        <p className="text-sm leading-6">
          <Inline nodes={block.content} />
        </p>
      );
    case "bulletList":
      return (
        <ul className="list-disc pl-6 text-sm">
          {block.content.map((item, index) => (
            <li key={index}>
              <PreviewBlocks blocks={item.content} />
            </li>
          ))}
        </ul>
      );
    case "orderedList":
      return (
        <ol className="list-decimal pl-6 text-sm">
          {block.content.map((item, index) => (
            <li key={index}>
              <PreviewBlocks blocks={item.content} />
            </li>
          ))}
        </ol>
      );
    case "listItem":
      return <PreviewBlocks blocks={block.content} />;
    case "callout":
      return (
        <div
          className="rounded-md border p-3"
          style={{ borderColor: "var(--tpl-border)" }}
        >
          <PreviewBlocks blocks={block.content} />
        </div>
      );
    case "button":
    case "email_button": {
      const accent = block.accentColor ?? "var(--tpl-accent)";
      const variant = block.variant ?? "solid";
      const align =
        block.alignment === "center" || block.alignment === "right"
          ? block.alignment
          : "left";
      const full = block.widthMode === "full";
      const variantStyle =
        variant === "outline"
          ? { color: accent, border: `1px solid ${accent}` }
          : variant === "soft"
            ? { backgroundColor: "#eff1f6", color: accent }
            : { backgroundColor: accent, color: "#fff" };
      return (
        <div style={{ textAlign: align }}>
          <span
            className={`rounded-md px-4 py-2 font-medium text-sm ${
              full ? "block text-center" : "inline-flex"
            }`}
            style={variantStyle}
          >
            {block.label}
          </span>
        </div>
      );
    }
    case "divider":
      return <hr style={{ borderColor: "var(--tpl-border)" }} />;
    case "image": {
      const presentation = imagePresentation(block);
      if (presentation.bleed) {
        return (
          <div className="-mx-6">
            <img
              src={block.url}
              alt={block.alt ?? ""}
              className="block w-full rounded-md"
            />
          </div>
        );
      }
      const align =
        presentation.alignment === "left"
          ? "mr-auto"
          : presentation.alignment === "right"
            ? "ml-auto"
            : "mx-auto";
      return (
        <img
          src={block.url}
          alt={block.alt ?? ""}
          className={cn(
            "max-w-full rounded-md",
            presentation.full ? "w-full" : align,
          )}
          style={
            presentation.width
              ? { width: `${presentation.width}px` }
              : undefined
          }
        />
      );
    }
    case "event_header": {
      const meta = [block.date, block.venue].filter(Boolean).join(" · ");
      const text = (
        <div className="min-w-0">
          <div className="font-semibold text-xl">{block.title}</div>
          {meta ? <div className="mt-1 text-sm opacity-75">{meta}</div> : null}
        </div>
      );
      if (block.bannerImage) {
        return (
          <div
            className={cn("-mx-6 space-y-4", isFirst ? "-mt-6" : "")}
            style={{ color: block.textColor }}
          >
            <img
              src={block.bannerImage.url}
              alt={block.bannerImage.alt ?? ""}
              className={cn(
                "block aspect-[3/1] w-full",
                isFirst ? "" : "rounded-md",
              )}
              style={{
                objectFit: block.bannerImage.objectFit,
                objectPosition: block.bannerImage.position,
              }}
            />
            <div className="px-6">{text}</div>
          </div>
        );
      }
      return (
        <div
          className={cn("-mx-6", isFirst ? "-mt-6" : "")}
          style={{
            backgroundColor: block.backgroundColor,
            color: block.textColor,
          }}
        >
          <div className="px-6 py-4">{text}</div>
        </div>
      );
    }
    case "file_download":
      return (
        <a
          href={block.url}
          rel="noreferrer"
          target="_blank"
          className="underline"
          style={{ color: "var(--tpl-accent)" }}
        >
          {block.label ?? block.url}
        </a>
      );
    case "link_block":
    case "map_link":
      return (
        <a
          href={block.href}
          rel="noreferrer"
          target="_blank"
          className="underline"
          style={{ color: "var(--tpl-accent)" }}
        >
          {block.label ?? block.href}
        </a>
      );
    case "attendee_details":
      return (
        <div>
          {block.heading ? (
            <div className="mb-1.5 font-semibold">{block.heading}</div>
          ) : null}
          <dl
            className={`grid grid-cols-[auto_1fr] gap-x-4 text-sm ${
              block.density === "compact" ? "gap-y-0.5" : "gap-y-1.5"
            }`}
          >
            {block.rows.map((row, index) => (
              <Fragment key={index}>
                <dt
                  className="font-medium"
                  style={{ color: "var(--tpl-muted)" }}
                >
                  {row.label}
                </dt>
                <dd>{row.value}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
      );
    default:
      // dynamic_block placeholder (kinds whose data resolution isn't shipped).
      return (
        <div
          className="rounded-md border border-dashed p-3 text-text-3 text-xs"
          style={{ borderColor: "var(--tpl-border)" }}
        >
          {block.kind}
        </div>
      );
  }
};

const PreviewBlocks = ({ blocks }: { blocks: ResolvedBlockNode[] }) => (
  <div className="flex flex-col" style={{ gap: "var(--tpl-block-gap)" }}>
    {blocks.map((block, index) => (
      <PreviewBlock key={index} block={block} isFirst={index === 0} />
    ))}
  </div>
);

const blockSpacingGap = (s: TemplateRenderStyle): number => {
  if (s.blockSpacing === "compact") return 16;
  if (s.blockSpacing === "spacious") return 36;
  return 24;
};

const pageStyle = (s: TemplateRenderStyle): CSSProperties =>
  ({
    backgroundColor: s.pageBackground,
    "--tpl-accent": s.accentColor,
    "--tpl-border": s.borderColor,
    "--tpl-muted": s.mutedTextColor,
    "--tpl-block-gap": `${blockSpacingGap(s)}px`,
  }) as CSSProperties;

export const PreviewModelRenderer = ({
  model,
}: {
  model: TemplateRenderModel;
}) => {
  const s = model.style;
  return (
    <div className="flex justify-center overflow-auto p-6" style={pageStyle(s)}>
      <div
        className="w-full overflow-hidden border p-6"
        style={{
          maxWidth: s.contentWidth,
          backgroundColor: s.contentBackground,
          color: s.textColor,
          borderColor: s.borderColor,
          borderRadius: s.cardRadius,
        }}
      >
        <PreviewBlocks blocks={model.content} />
      </div>
    </div>
  );
};
