import type {
  ResolvedBlockNode,
  ResolvedInlineNode,
  TemplateRenderModel,
} from "@runsheet/template-renderer";

const fileDownloadLabel = (
  block: Extract<ResolvedBlockNode, { type: "file_download" }>,
): string => block.label ?? block.name ?? block.url;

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
export const renderAttendeeEmailText = (model: TemplateRenderModel): string =>
  blocksText(model.content)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
