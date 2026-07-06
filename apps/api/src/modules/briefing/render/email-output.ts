import {
  buttonPresentation,
  calloutPalette,
  fileDownloadMetadataLabel,
  imagePresentation,
} from "@runsheet/template-renderer";
import type {
  ResolvedBlockNode,
  ResolvedButton,
  ResolvedInlineNode,
  TemplateRenderModel,
  TemplateRenderStyle,
} from "./model";

/**
 * Conservative, email-client-safe serializers for the resolved
 * `TemplateRenderModel` (attendee email output). Both consume the SAME model the
 * preview/external surfaces use — variables already substituted, visibility
 * evaluated, media resolved, and the action button target injected
 * (`renderTemplate`). Styling is inline and taken from the template's own resolved
 * style; user-resolved text is HTML-escaped. No sending happens here.
 */

const FONT_FAMILY =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Hrefs are already scheme-validated upstream (`isSafeHref`); escape for the attribute.
const escapeAttr = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

type EmailRenderContext = {
  compactText?: boolean;
};

const inlineHtml = (nodes: ResolvedInlineNode[]): string =>
  nodes
    .map((node) => {
      let html = escapeHtml(node.text);
      for (const mark of node.marks ?? []) {
        if (mark.type === "bold") html = `<strong>${html}</strong>`;
        else if (mark.type === "italic") html = `<em>${html}</em>`;
        else if (mark.type === "underline") html = `<u>${html}</u>`;
        else if (mark.type === "link")
          html = `<a href="${escapeAttr(mark.href)}">${html}</a>`;
      }
      return html;
    })
    .join("");

const buttonHtml = (
  block: ResolvedButton,
  style: TemplateRenderStyle,
): string => {
  const label = escapeHtml(block.label);
  // No resolved target — render the label as plain emphasized text. The email
  // orchestrator fails the render before this for a required action button.
  if (!block.href)
    return `<p style="margin:0 0 14px;font-weight:600;">${label}</p>`;
  // Presentation falls back to the template accent when the block has no override.
  const presentation = buttonPresentation(block, style.accentColor);
  const cellStyle =
    presentation.variant === "outline"
      ? `background:${style.contentBackground};border:1px solid ${presentation.accentColor};`
      : presentation.variant === "soft"
        ? "background:#eff1f6;border:1px solid #eff1f6;"
        : `background:${presentation.accentColor};border:1px solid ${presentation.accentColor};`;
  const anchorBox = presentation.full
    ? "display:block;text-align:center;"
    : "display:inline-block;";
  const tableWidth = presentation.full ? "width:100%;" : "";
  return `<table role="presentation" align="${presentation.alignment}" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;${tableWidth}"><tr><td style="border-radius:6px;${cellStyle}"><a href="${escapeAttr(block.href)}" style="${anchorBox}padding:12px 20px;color:${presentation.textColor};font-weight:600;text-decoration:none;border-radius:6px;font-family:${FONT_FAMILY};">${label}</a></td></tr></table>`;
};

const imageHtml = (
  block: Extract<ResolvedBlockNode, { type: "image" }>,
): string => {
  const presentation = imagePresentation(block);
  const widthStyle = presentation.width
    ? `width:${presentation.width}px;`
    : presentation.full
      ? "width:100%;"
      : "";
  const tableWidth = presentation.full ? "width:100%;" : "";
  return `<table role="presentation" align="${presentation.alignment}" cellpadding="0" cellspacing="0" style="margin:0 0 14px;${tableWidth}"><tr><td><img src="${escapeAttr(block.url)}" alt="${escapeAttr(block.alt ?? "")}" style="display:block;max-width:100%;${widthStyle}border-radius:6px;" /></td></tr></table>`;
};

const fileDownloadLabel = (
  block: Extract<ResolvedBlockNode, { type: "file_download" }>,
): string => block.label ?? block.name ?? block.url;

const fileDownloadHtml = (
  block: Extract<ResolvedBlockNode, { type: "file_download" }>,
  style: TemplateRenderStyle,
): string => {
  const label = escapeHtml(fileDownloadLabel(block));
  const metadata = fileDownloadMetadataLabel(block);
  const metaHtml = metadata
    ? `<br /><span style="color:${style.mutedTextColor};font-size:12px;">${escapeHtml(metadata)}</span>`
    : "";
  return `<p style="margin:0 0 14px;"><a href="${escapeAttr(block.url)}" style="color:${style.accentColor};">${label}</a>${metaHtml}</p>`;
};

const eventHeaderHtmlText = (
  block: Extract<ResolvedBlockNode, { type: "event_header" }>,
): string =>
  [block.title, block.date, block.location]
    .filter((value): value is string => Boolean(value))
    .map(escapeHtml)
    .join("<br />");

const eventHeaderHtml = (
  block: Extract<ResolvedBlockNode, { type: "event_header" }>,
): string => {
  const body = eventHeaderHtmlText(block);
  if (block.bannerImage) {
    return `<div style="margin:-28px -28px 18px;"><img src="${escapeAttr(block.bannerImage.url)}" alt="${escapeAttr(block.bannerImage.alt ?? "")}" style="display:block;width:100%;max-width:100%;height:auto;border-radius:0;object-fit:${block.bannerImage.objectFit};object-position:${block.bannerImage.position};" /><div style="padding:12px 28px 0;color:${block.textColor};font-weight:600;">${body}</div></div>`;
  }
  return `<div style="margin:-28px -28px 18px;background:${block.backgroundColor};color:${block.textColor};font-weight:600;"><div style="padding:18px 28px;">${body}</div></div>`;
};

/** Renders one resolved block to email-safe HTML. */
const renderEmailBlockHtml = (
  block: ResolvedBlockNode,
  style: TemplateRenderStyle,
  context: EmailRenderContext = {},
): string => {
  switch (block.type) {
    case "paragraph":
      return context.compactText
        ? `<p style="margin:0;color:${style.mutedTextColor};font-size:14px;line-height:1.55;">${inlineHtml(block.content)}</p>`
        : `<p style="margin:0 0 14px;">${inlineHtml(block.content)}</p>`;
    case "heading": {
      const size = context.compactText
        ? "14px"
        : block.level === 2
          ? "20px"
          : "16px";
      const margin = context.compactText ? "0 0 3px" : "0 0 12px";
      return `<h${block.level} style="margin:${margin};font-size:${size};font-weight:600;line-height:1.35;">${inlineHtml(block.content)}</h${block.level}>`;
    }
    case "bulletList":
      return `<ul style="margin:0 0 14px;padding-left:22px;">${block.content
        .map(
          (item) =>
            `<li style="margin:0 0 6px;">${blocksHtml(item.content, style, context)}</li>`,
        )
        .join("")}</ul>`;
    case "orderedList":
      return `<ol style="margin:0 0 14px;padding-left:22px;">${block.content
        .map(
          (item) =>
            `<li style="margin:0 0 6px;">${blocksHtml(item.content, style, context)}</li>`,
        )
        .join("")}</ol>`;
    case "listItem":
      return blocksHtml(block.content, style, context);
    case "callout": {
      const palette = calloutPalette(block.tone);
      const icon =
        block.tone === "success" ? "✓" : block.tone === "info" ? "i" : "!";
      return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 14px;background:${palette.background};border:1px solid ${palette.border};border-radius:10px;"><tr><td style="width:20px;padding:15px 0 15px 17px;vertical-align:top;color:${palette.icon};font-weight:700;line-height:20px;text-align:center;">${icon}</td><td style="padding:15px 17px 15px 13px;vertical-align:top;">${blocksHtml(block.content, style, { ...context, compactText: true })}</td></tr></table>`;
    }
    case "button":
    case "email_button":
      return buttonHtml(block, style);
    case "divider":
      return `<hr style="border:none;border-top:1px solid ${style.borderColor};margin:18px 0;" />`;
    case "image":
      return imageHtml(block);
    case "event_header":
      return eventHeaderHtml(block);
    case "file_download":
      return fileDownloadHtml(block, style);
    case "link_block":
    case "map_link":
      return `<p style="margin:0 0 14px;"><a href="${escapeAttr(block.href)}" style="color:${style.accentColor};">${escapeHtml(block.label ?? block.href)}</a></p>`;
    case "attendee_details": {
      const pad = block.density === "compact" ? "1px" : "4px";
      const heading = block.heading
        ? `<div style="font-weight:600;color:${style.textColor};margin:0 0 6px;">${escapeHtml(block.heading)}</div>`
        : "";
      const rows = block.rows
        .map(
          (row) =>
            `<tr><td style="padding:${pad} 12px ${pad} 0;color:${style.mutedTextColor};vertical-align:top;">${escapeHtml(row.label)}</td><td style="padding:${pad} 0;">${escapeHtml(row.value)}</td></tr>`,
        )
        .join("");
      return `<div style="margin:0 0 14px;">${heading}<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;">${rows}</table></div>`;
    }
    default:
      // dynamic_block: unresolved data placeholder — omitted from email output.
      return "";
  }
};

const blocksHtml = (
  blocks: ResolvedBlockNode[],
  style: TemplateRenderStyle,
  context: EmailRenderContext = {},
): string =>
  blocks.map((block) => renderEmailBlockHtml(block, style, context)).join("");

/** Renders the resolved model to a full, email-client-safe HTML document. */
export const renderEmailHtml = (model: TemplateRenderModel): string => {
  const s = model.style;
  const body = blocksHtml(model.content, s);
  return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body style="margin:0;padding:0;background:${s.pageBackground};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${s.pageBackground};"><tr><td align="center" style="padding:24px;"><table role="presentation" width="${s.contentWidth}" cellpadding="0" cellspacing="0" style="width:100%;max-width:${s.contentWidth}px;background:${s.contentBackground};border:1px solid ${s.borderColor};border-radius:${s.cardRadius}px;"><tr><td style="padding:28px;color:${s.textColor};font-family:${FONT_FAMILY};font-size:14px;line-height:1.6;">${body}</td></tr></table></td></tr></table></body></html>`;
};

const inlineText = (nodes: ResolvedInlineNode[]): string =>
  nodes.map((node) => node.text).join("");

/** Renders one resolved block to the plain-text email fallback. */
const renderEmailBlockText = (block: ResolvedBlockNode): string => {
  switch (block.type) {
    case "paragraph":
    case "heading":
      return inlineText(block.content);
    case "bulletList":
      return block.content
        .map((item) => `- ${blocksText(item.content)}`)
        .join("\n");
    case "orderedList":
      return block.content
        .map((item, index) => `${index + 1}. ${blocksText(item.content)}`)
        .join("\n");
    case "listItem":
      return blocksText(block.content);
    case "callout":
      return blocksText(block.content);
    case "button":
    case "email_button":
      return block.href ? `${block.label}: ${block.href}` : block.label;
    case "divider":
      return "----";
    case "image":
      return block.alt ?? "";
    case "event_header":
      return [block.title, block.date, block.location]
        .filter((value): value is string => Boolean(value))
        .join("\n");
    case "file_download":
      return `${fileDownloadLabel(block)}: ${block.url}`;
    case "link_block":
    case "map_link":
      return block.label ? `${block.label}: ${block.href}` : block.href;
    case "attendee_details":
      return [
        ...(block.heading ? [block.heading] : []),
        ...block.rows.map((row) => `${row.label}: ${row.value}`),
      ].join("\n");
    default:
      return "";
  }
};

const blocksText = (blocks: ResolvedBlockNode[]): string =>
  blocks
    .map(renderEmailBlockText)
    .filter((segment) => segment.length > 0)
    .join("\n\n");

/** Renders the resolved model to a plain-text fallback (no HTML, no raw tokens). */
export const renderEmailText = (model: TemplateRenderModel): string =>
  blocksText(model.content)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
