import {
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  InfoIcon,
  MapPinIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { cn } from "../lib/utils";
import { InlineContent } from "./inline";
import type {
  BriefingCalloutTone,
  ResolvedAssignedItems,
  ResolvedAttendeeDetails,
  ResolvedBlockNode,
  ResolvedButton,
  ResolvedCallout,
  ResolvedFileDownload,
  ResolvedHeading,
  ResolvedImage,
  ResolvedLinkBlock,
  ResolvedListItem,
  ResolvedParagraph,
} from "./model";
import {
  calloutPalette,
  fileDownloadHref,
  isSupportedBriefingNode,
} from "./nodes";

const borderStyle = { borderColor: "var(--bf-border)" } as const;

// --- leaf blocks -----------------------------------------------------------

const Heading = ({ node }: { node: ResolvedHeading }) => {
  const className =
    node.level === 2 ? "text-xl font-semibold" : "text-lg font-semibold";
  return node.level === 2 ? (
    <h2 className={className} style={{ color: "var(--bf-text)" }}>
      <InlineContent content={node.content} inHeading />
    </h2>
  ) : (
    <h3 className={className} style={{ color: "var(--bf-text)" }}>
      <InlineContent content={node.content} inHeading />
    </h3>
  );
};

const Paragraph = ({ node }: { node: ResolvedParagraph }) => (
  <p className="text-[15px] leading-7" style={{ color: "var(--bf-text)" }}>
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
    <li key={index} style={{ color: "var(--bf-text)" }}>
      <Blocks content={item.content} />
    </li>
  ));
  return ordered ? (
    <ol className={className}>{body}</ol>
  ) : (
    <ul className={className}>{body}</ul>
  );
};

const CALLOUT_ICON: Record<BriefingCalloutTone, typeof InfoIcon> = {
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
      className="flex gap-3 rounded-lg border p-4"
      style={{
        backgroundColor: palette.background,
        borderColor: palette.border,
      }}
    >
      <Icon
        className="mt-0.5 size-5 shrink-0"
        style={{ color: "var(--bf-text)" }}
      />
      <div
        className="min-w-0 flex-1 space-y-2"
        style={{ color: "var(--bf-text)" }}
      >
        <Blocks content={node.content} />
      </div>
    </div>
  );
};

const Button = ({ node }: { node: ResolvedButton }) => {
  const base =
    "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors";
  if (node.style === "link") {
    const linkClass = "underline underline-offset-2";
    return node.href ? (
      <a
        href={node.href}
        className={linkClass}
        style={{ color: "var(--bf-accent)" }}
        target="_blank"
        rel="noreferrer noopener"
      >
        {node.label}
      </a>
    ) : (
      <span className={linkClass} style={{ color: "var(--bf-accent)" }}>
        {node.label}
      </span>
    );
  }
  const isPrimary = node.style === "primary";
  const visual = isPrimary
    ? { backgroundColor: "var(--bf-accent)", color: "#FFFFFF" }
    : { borderColor: "var(--bf-border)", color: "var(--bf-text)" };
  const className = cn(base, isPrimary ? "" : "border bg-transparent");
  return (
    <div>
      {node.href ? (
        <a
          href={node.href}
          className={className}
          style={visual}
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
          style={visual}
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
  const bleed = node.widthMode === "bleed" || node.widthMode === "full";
  if (bleed) {
    // Escape the content padding so the image spans the card; if it leads the
    // page it also escapes the top padding and clips to the card's rounded top
    // (the content box sets `overflow-hidden`).
    return (
      <div className={cn("-mx-6 sm:-mx-8", isFirst && "-mt-6 sm:-mt-8")}>
        <img src={node.url} alt={alt} className="block w-full" />
      </div>
    );
  }
  const align =
    node.alignment === "left"
      ? "mr-auto"
      : node.alignment === "right"
        ? "ml-auto"
        : "mx-auto";
  return (
    <img
      src={node.url}
      alt={alt}
      className={cn("block h-auto max-w-full rounded-md", align)}
      style={node.width ? { width: `${node.width}px` } : undefined}
    />
  );
};

const FileDownload = ({ node }: { node: ResolvedFileDownload }) => (
  <a
    href={fileDownloadHref(node)}
    download
    target="_blank"
    rel="noreferrer noopener"
    className="flex items-center gap-3 rounded-lg border p-3 text-[15px]"
    style={{ ...borderStyle, color: "var(--bf-text)" }}
  >
    <FileTextIcon
      className="size-5 shrink-0"
      style={{ color: "var(--bf-accent)" }}
    />
    <span className="min-w-0 flex-1 truncate font-medium">
      {node.label ?? "Download"}
    </span>
    <DownloadIcon
      className="size-4 shrink-0"
      style={{ color: "var(--bf-text)" }}
    />
  </a>
);

const LinkRow = ({ node }: { node: ResolvedLinkBlock }) => {
  const Icon = node.type === "map_link" ? MapPinIcon : ExternalLinkIcon;
  const label =
    node.label ?? (node.type === "map_link" ? "View map" : node.href);
  return (
    <a
      href={node.href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-1.5 text-[15px] underline underline-offset-2"
      style={{ color: "var(--bf-accent)" }}
    >
      <Icon className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{label}</span>
    </a>
  );
};

// --- smart blocks (normal text color only; hierarchy from weight + border) --

const AttendeeDetails = ({ node }: { node: ResolvedAttendeeDetails }) => {
  if (node.rows.length === 0) return null;
  return (
    <dl className="text-[15px]" style={{ color: "var(--bf-text)" }}>
      {node.rows.map((row, index) => (
        <div
          key={index}
          className="flex flex-col gap-0.5 border-b py-2.5 last:border-b-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
          style={borderStyle}
        >
          <dt className="font-normal">{row.label}</dt>
          <dd className="font-medium sm:text-right">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
};

const AssignedItems = ({ node }: { node: ResolvedAssignedItems }) => {
  if (node.groups.length === 0) return null;
  return (
    <div className="text-[15px]" style={{ color: "var(--bf-text)" }}>
      {node.groups.map((group, groupIndex) => (
        <div
          key={groupIndex}
          className="mt-5 border-t pt-5 first:mt-0 first:border-t-0 first:pt-0"
          style={borderStyle}
        >
          <h4 className="mb-2 font-semibold">{group.label}</h4>
          <ul className="space-y-1.5">
            {group.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex gap-3">
                <span className="w-9 shrink-0 font-medium tabular-nums">
                  {item.quantity} &times;
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{item.name}</div>
                  {item.note ? (
                    <div className="text-sm leading-6">{item.note}</div>
                  ) : null}
                  {item.status ? (
                    <div className="mt-0.5 text-xs font-medium uppercase tracking-wide">
                      {item.status}
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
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
    case "file_download":
      return <FileDownload node={node} />;
    case "link_block":
    case "map_link":
      return <LinkRow node={node} />;
    case "attendee_details":
      return <AttendeeDetails node={node} />;
    case "assigned_items":
      return <AssignedItems node={node} />;
    default:
      // dynamic_block placeholders and any future/unknown kind → skipped.
      return null;
  }
};

/**
 * Renders a list of resolved blocks. Unsupported kinds are filtered out
 * defensively (never raw HTML). Vertical rhythm comes from the wrapper.
 */
export const Blocks = ({ content }: { content: ResolvedBlockNode[] }) => {
  const nodes = content.filter(isSupportedBriefingNode);
  return (
    <div className="space-y-5">
      {nodes.map((node, index) => (
        <BlockNode key={index} node={node} isFirst={index === 0} />
      ))}
    </div>
  );
};
