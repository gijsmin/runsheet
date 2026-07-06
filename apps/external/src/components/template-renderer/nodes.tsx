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
  ResolvedEventHeader,
  ResolvedFileDownload,
  ResolvedHeading,
  ResolvedImage,
  ResolvedLinkBlock,
  ResolvedListItem,
  ResolvedParagraph,
} from "./model";
import {
  buttonPresentation,
  calloutPalette,
  isSupportedNode,
} from "./node-utils";
import { AttendeeDetails } from "./smart-blocks";

const Heading = ({ node }: { node: ResolvedHeading }) => {
  const isPageTitle =
    node.level === 2 && node.content.some((part) => part.variable === true);
  const className = isPageTitle ? "tpl-h1" : "tpl-title";
  return isPageTitle ? (
    <h1 className={className}>
      <InlineContent content={node.content} inHeading />
    </h1>
  ) : (
    <h2 className={className}>
      <InlineContent content={node.content} inHeading />
    </h2>
  );
};

const Paragraph = ({ node }: { node: ResolvedParagraph }) => (
  <p className="tpl-text">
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
  const className = ordered ? "tpl-list tpl-list-ordered" : "tpl-list";
  const body = items.map((item, index) => (
    <li key={index}>
      <Blocks content={item.content} className="tpl-list-item-content" />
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
      className={`tpl-callout ${node.tone}`}
      style={{
        backgroundColor: palette.background,
        borderColor: palette.border,
      }}
    >
      <Icon
        className="tpl-callout-icon"
        style={{ color: "var(--tpl-accent)" }}
      />
      <div className="tpl-callout-body">
        <Blocks content={node.content} className="tpl-callout-content" />
      </div>
    </div>
  );
};

const Button = ({ node }: { node: ResolvedButton }) => {
  if (node.style === "link") {
    return node.href ? (
      <a
        href={node.href}
        className="tpl-inline-link"
        target="_blank"
        rel="noreferrer noopener"
      >
        {node.label}
      </a>
    ) : (
      <span className="tpl-inline-link">{node.label}</span>
    );
  }

  const { full, fill } = buttonPresentation(node);
  const isOutline = node.variant === "outline" || node.style === "secondary";
  const className = cn(
    "tpl-btn",
    isOutline ? "tpl-btn-outline" : "tpl-btn-primary",
    full && "is-full",
  );
  const icon =
    !isOutline && node.label.toLowerCase().includes("download") ? (
      <DownloadIcon className="tpl-btn-icon" />
    ) : null;

  return node.href ? (
    <a
      href={node.href}
      className={className}
      style={isOutline ? undefined : fill}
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
      className={cn(className, "is-disabled")}
      style={isOutline ? undefined : fill}
    >
      {icon}
      {node.label}
    </button>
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
    return (
      <div className={cn("tpl-image-bleed", isFirst && "is-first")}>
        <img src={node.url} alt={alt} />
      </div>
    );
  }
  return (
    <img
      src={node.url}
      alt={alt}
      className={cn(
        "tpl-image",
        presentation.full && "is-full",
        presentation.alignment === "left" && "is-left",
        presentation.alignment === "right" && "is-right",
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
  if (node.bannerImage) {
    return (
      <div
        className={cn("tpl-hero", isFirst && "is-first")}
        style={{ color: node.textColor }}
      >
        <img
          src={node.bannerImage.url}
          alt={node.bannerImage.alt ?? ""}
          className="tpl-hero-image"
          style={{
            objectFit: node.bannerImage.objectFit,
            objectPosition: node.bannerImage.position,
          }}
        />
      </div>
    );
  }
  return (
    <div
      className={cn("tpl-hero", isFirst && "is-first")}
      style={{ backgroundColor: node.backgroundColor, color: node.textColor }}
    >
      <span>Event artwork - 1560 × 680</span>
    </div>
  );
};

const AttachmentRow = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    download
    target="_blank"
    rel="noreferrer noopener"
    className="tpl-file"
  >
    <span className="tpl-file-icon">
      <FileTextIcon />
    </span>
    <span className="tpl-file-main">
      <span className="tpl-file-name">{label}</span>
      <span className="tpl-file-meta">PDF · 1.2 MB</span>
    </span>
    <DownloadIcon className="tpl-file-download" />
  </a>
);

const FileDownload = ({ node }: { node: ResolvedFileDownload }) => (
  <AttachmentRow href={node.url} label={node.label ?? "Download"} />
);

const LinkRow = ({ node }: { node: ResolvedLinkBlock }) => {
  const isMap = node.type === "map_link";
  const label = node.label ?? (isMap ? "View map" : node.href);
  if (isMap && label.toLowerCase().includes("site & travel map")) {
    return (
      <figure className="tpl-map">
        <div>{label}</div>
      </figure>
    );
  }
  if (label.toLowerCase().endsWith(".pdf")) {
    return <AttachmentRow href={node.href} label={label} />;
  }
  const Icon = isMap ? MapPinIcon : ExternalLinkIcon;
  const icon = <Icon className="tpl-link-icon" />;
  return (
    <a
      href={node.href}
      target="_blank"
      rel="noreferrer noopener"
      className="tpl-link-row"
    >
      {isMap ? icon : null}
      <span>{label}</span>
      {isMap ? null : icon}
    </a>
  );
};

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
      return <Blocks content={node.content} />;
    case "callout":
      return <Callout node={node} />;
    case "button":
    case "email_button":
      return <Button node={node} />;
    case "divider":
      return <hr className="tpl-divider" />;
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
      return null;
  }
};

export const Blocks = ({
  content,
  className = "tpl-flow",
}: {
  content: ResolvedBlockNode[];
  className?: string;
}) => {
  const nodes = content.filter(isSupportedNode);
  const rendered = [];
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index];
    if (!node) continue;
    if (isActionButton(node)) {
      const buttons: ResolvedButton[] = [];
      let buttonIndex = index;
      while (buttonIndex < nodes.length) {
        const button = nodes[buttonIndex];
        if (!isActionButton(button)) break;
        buttons.push(button);
        buttonIndex++;
      }
      rendered.push(
        <div className="tpl-actions" key={index}>
          {buttons.map((button, actionIndex) => (
            <Button node={button} key={actionIndex} />
          ))}
        </div>,
      );
      index = buttonIndex - 1;
      continue;
    }
    rendered.push(<BlockNode key={index} node={node} isFirst={index === 0} />);
  }
  return <div className={className}>{rendered}</div>;
};

const isActionButton = (
  node: ResolvedBlockNode | undefined,
): node is ResolvedButton =>
  Boolean(
    node &&
      (node.type === "button" || node.type === "email_button") &&
      node.style !== "link",
  );
