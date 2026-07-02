import { imagePresentation } from "@runsheet/template-renderer";
import {
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  InfoIcon,
  MapPinIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { InlineContent } from "./inline";
import type {
  CalloutTone,
  ResolvedBlockNode,
  ResolvedButton,
  ResolvedCallout,
  ResolvedFileDownload,
  ResolvedHeading,
  ResolvedImage,
  ResolvedEventHeader,
  ResolvedLinkBlock,
  ResolvedListItem,
  ResolvedParagraph,
} from "./model";
import {
  borderStyle,
  buttonPresentation,
  calloutPalette,
  fileDownloadHref,
  isSupportedNode,
} from "./node-utils";
import { AttendeeDetails } from "./smart-blocks";

// --- leaf blocks -----------------------------------------------------------

const Heading = ({ node }: { node: ResolvedHeading }) => {
  // Negative bottom margin tightens the gap to the block a heading introduces
  // (it composes with the flow's flex `gap`), grouping the heading with its
  // content while the section lead above it keeps the between-section rhythm.
  const className = cn(
    "-mb-2",
    node.level === 2
      ? "text-[clamp(28px,3.6vw,34px)] font-semibold leading-[1.14] tracking-[-0.028em] max-sm:text-[26px]"
      : "mt-3.5 text-[19px] font-semibold leading-[1.3] tracking-[-0.018em] sm:mt-[18px]",
  );
  return node.level === 2 ? (
    <h2 className={className} style={{ color: "var(--tpl-text)" }}>
      <InlineContent content={node.content} inHeading />
    </h2>
  ) : (
    <h3 className={className} style={{ color: "var(--tpl-text)" }}>
      <InlineContent content={node.content} inHeading />
    </h3>
  );
};

const Paragraph = ({ node }: { node: ResolvedParagraph }) => (
  <p
    className="text-[15.5px] leading-[1.68]"
    style={{ color: "var(--tpl-text)" }}
  >
    <InlineContent content={node.content} />
  </p>
);

const List = ({
  ordered,
  items,
}: {
  ordered: boolean;
  items: ResolvedListItem[];
}) => {
  const className = cn(
    "space-y-1 pl-5 text-[15px] leading-7",
    ordered ? "list-decimal" : "list-disc",
  );
  const body = items.map((item, index) => (
    <li key={index} style={{ color: "var(--tpl-text)" }}>
      <Blocks content={item.content} />
    </li>
  ));
  return ordered ? (
    <ol className={className}>{body}</ol>
  ) : (
    <ul className={className}>{body}</ul>
  );
};

const CALLOUT_ICON: Record<CalloutTone, typeof InfoIcon> = {
  info: InfoIcon,
  success: InfoIcon,
  warning: TriangleAlertIcon,
  danger: TriangleAlertIcon,
};

const Callout = ({ node }: { node: ResolvedCallout }) => {
  const palette = calloutPalette(node.tone);
  const Icon = CALLOUT_ICON[node.tone] ?? InfoIcon;
  return (
    <div
      className="flex gap-3 rounded-[10px] border px-[17px] py-[15px]"
      style={{
        backgroundColor: palette.background,
        borderColor: palette.border,
      }}
    >
      <Icon
        className="mt-px size-5 shrink-0"
        style={{ color: "var(--tpl-text)" }}
      />
      <div className="min-w-0 flex-1" style={{ color: "var(--tpl-text)" }}>
        <Blocks
          content={node.content}
          className="flex flex-col gap-[3px] [&_p]:text-[14px] [&_p]:leading-[1.55]"
        />
      </div>
    </div>
  );
};

const Button = ({ node }: { node: ResolvedButton }) => {
  // The `link` style stays a text link — an external-only affordance the email and
  // preview renderers lack; keep it as-is.
  if (node.style === "link") {
    const linkClass = "underline underline-offset-2";
    return node.href ? (
      <a
        href={node.href}
        className={linkClass}
        style={{ color: "var(--tpl-accent)" }}
        target="_blank"
        rel="noreferrer noopener"
      >
        {node.label}
      </a>
    ) : (
      <span className={linkClass} style={{ color: "var(--tpl-accent)" }}>
        {node.label}
      </span>
    );
  }
  // Otherwise a real action button: variant (fill), accentColor, alignment, and
  // width come from the resolved presentation — matching the email + dashboard
  // preview renderers so the public page no longer drops the author's styling.
  const { alignment, full, fill, fillClassName } = buttonPresentation(node);
  const className = cn(
    "inline-flex h-11 items-center justify-center gap-2 rounded-[9px] px-[18px] text-sm font-medium transition-colors",
    full ? "w-full" : "w-full sm:w-fit",
    fillClassName,
  );
  return (
    <div style={{ textAlign: alignment }}>
      {node.href ? (
        <a
          href={node.href}
          className={className}
          style={fill}
          target="_blank"
          rel="noreferrer noopener"
        >
          {node.label}
        </a>
      ) : (
        <button
          type="button"
          disabled
          className={cn(className, "cursor-not-allowed opacity-60")}
          style={fill}
        >
          {node.label}
        </button>
      )}
    </div>
  );
};

const ImageBlock = ({
  node,
  isFirst,
}: {
  node: ResolvedImage;
  isFirst: boolean;
}) => {
  const alt = node.alt ?? "";
  const presentation = imagePresentation(node);
  if (presentation.bleed) {
    // Escape the content padding so the image spans the card; if it leads the
    // page it also escapes the top padding and clips to the card's rounded top
    // (the content box sets `overflow-hidden`).
    return (
      <div className={cn("-mx-6 sm:-mx-8", isFirst && "-mt-6 sm:-mt-8 mb-4")}>
        <img src={node.url} alt={alt} className="block w-full" />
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
      src={node.url}
      alt={alt}
      className={cn(
        "block h-auto max-w-full rounded-md",
        presentation.full ? "w-full" : align,
      )}
      style={
        presentation.width ? { width: `${presentation.width}px` } : undefined
      }
    />
  );
};

const EventHeader = ({
  node,
  isFirst,
}: {
  node: ResolvedEventHeader;
  isFirst: boolean;
}) => {
  const meta = [node.date, node.venue].filter(Boolean).join(" · ");
  const text = (
    <div className="min-w-0">
      <h2 className="font-semibold text-[24px] leading-[1.15] tracking-[-0.018em] sm:text-[28px]">
        {node.title}
      </h2>
      {meta ? <p className="mt-1 text-[14px] opacity-75">{meta}</p> : null}
    </div>
  );
  if (node.bannerImage) {
    return (
      <div
        className={cn("-mx-6 space-y-4 sm:-mx-8", isFirst && "-mt-6 sm:-mt-8")}
        style={{ color: node.textColor }}
      >
        <img
          src={node.bannerImage.url}
          alt={node.bannerImage.alt ?? ""}
          className={cn(
            "block aspect-[3/1] w-full",
            isFirst ? "" : "rounded-[10px]",
          )}
          style={{
            objectFit: node.bannerImage.objectFit,
            objectPosition: node.bannerImage.position,
          }}
        />
        <div className="px-6 sm:px-8">{text}</div>
      </div>
    );
  }
  return (
    <div
      className={cn("-mx-6 sm:-mx-8", isFirst && "-mt-6 sm:-mt-8")}
      style={{ backgroundColor: node.backgroundColor, color: node.textColor }}
    >
      <div className="px-6 py-5 sm:px-8">{text}</div>
    </div>
  );
};

const FileDownload = ({ node }: { node: ResolvedFileDownload }) => (
  <a
    href={fileDownloadHref(node)}
    download
    target="_blank"
    rel="noreferrer noopener"
    className="flex items-center gap-[13px] rounded-[10px] border px-[15px] py-[13px] hover:bg-[color-mix(in_srgb,var(--tpl-accent)_3%,#fff)] transition-colors"
    style={{ ...borderStyle, color: "var(--tpl-text)" }}
  >
    <span
      className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
      style={{
        backgroundColor: "color-mix(in srgb, var(--tpl-accent) 9%, #fff)",
      }}
    >
      <FileTextIcon className="size-5" style={{ color: "var(--tpl-accent)" }} />
    </span>
    <span className="min-w-0 flex-1 truncate text-[14px] font-medium">
      {node.label ?? "Download"}
    </span>
    <DownloadIcon
      className="size-4 shrink-0"
      style={{ color: "var(--tpl-muted)" }}
    />
  </a>
);

const LinkRow = ({ node }: { node: ResolvedLinkBlock }) => {
  const isMap = node.type === "map_link";
  const Icon = isMap ? MapPinIcon : ExternalLinkIcon;
  const label = node.label ?? (isMap ? "View map" : node.href);
  const icon = <Icon className="size-[15px] shrink-0 opacity-85" />;
  return (
    <a
      href={node.href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex w-fit items-center gap-[7px] text-[15px] font-medium"
      style={{ color: "var(--tpl-accent)" }}
    >
      {isMap ? icon : null}
      <span className="min-w-0 truncate">{label}</span>
      {isMap ? null : icon}
    </a>
  );
};

// --- dispatch --------------------------------------------------------------

const BlockNode = ({
  node,
  isFirst,
}: {
  node: ResolvedBlockNode;
  isFirst: boolean;
}) => {
  switch (node.type) {
    case "paragraph":
      return <Paragraph node={node} />;
    case "heading":
      return <Heading node={node} />;
    case "bulletList":
      return <List ordered={false} items={node.content} />;
    case "orderedList":
      return <List ordered items={node.content} />;
    case "listItem":
      // A bare listItem (lists render their own items) → flatten its blocks.
      return <Blocks content={node.content} />;
    case "callout":
      return <Callout node={node} />;
    case "button":
    case "email_button":
      return <Button node={node} />;
    case "divider":
      return <hr className="border-0 border-t" style={borderStyle} />;
    case "image":
      return <ImageBlock node={node} isFirst={isFirst} />;
    case "event_header":
      return <EventHeader node={node} isFirst={isFirst} />;
    case "file_download":
      return <FileDownload node={node} />;
    case "link_block":
    case "map_link":
      return <LinkRow node={node} />;
    case "attendee_details":
      return <AttendeeDetails node={node} />;
    default:
      // dynamic_block placeholders and any future/unknown kind → skipped.
      return null;
  }
};

/**
 * Renders a list of resolved blocks. Unsupported kinds are filtered out
 * defensively (never raw HTML). Vertical rhythm comes from the wrapper: the
 * document flow uses the design's block gap, while nested contexts (e.g. a
 * callout body) pass a tighter `className`.
 */
export const Blocks = ({
  content,
  className = "flex flex-col gap-5 sm:gap-[22px]",
}: {
  content: ResolvedBlockNode[];
  className?: string;
}) => {
  const nodes = content.filter(isSupportedNode);
  return (
    <div className={className}>
      {nodes.map((node, index) => (
        // Index key is safe: resolved content is immutable per render (no reorder).
        <BlockNode key={index} node={node} isFirst={index === 0} />
      ))}
    </div>
  );
};
