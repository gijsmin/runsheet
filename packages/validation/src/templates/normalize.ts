import { getBlockCategory } from "./block-categories";
import { eventHeaderConfigSchema } from "./block-configs";
import { isBlockAllowedForType } from "./block-registry";
import {
  type BlockNode,
  type ConditionalContentNode,
  type HeadingNode,
  isSectionBodyKind,
  type SectionNode,
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateDocument,
} from "./document";
import type { TemplateType } from "./enums";

/**
 * Migrates an older "flat" `TemplateDocument` to the section-shaped model the
 * block-card editor expects, so the editor accepts both shapes on load. (The
 * render path is dual-shape and resolves either shape directly — it does not call
 * this.) Pure and **idempotent** — a normalized document returns unchanged.
 *
 * - Runs of loose top-level editable text blocks are wrapped into `section`s,
 *   splitting on plain-text headings (the heading text seeds the section title,
 *   `showTitle: true`).
 * - A top-level `conditional_content` becomes a `section` carrying that rule as
 *   its `visibility`.
 * - Standalone `divider` and all system/hybrid blocks stay at top level; loose
 *   `image`s, `file_download`s, and `callout`s are absorbed into a section body
 *   (rich text now).
 * - A `briefing_page` gains an `event_header` at the top if it lacks one.
 */
export const normalizeTemplateDocument = (
  doc: TemplateDocument,
  templateType: TemplateType,
): TemplateDocument => {
  // Only briefing_page / attendee_email use sections; leave others untouched.
  if (!isBlockAllowedForType("section", templateType)) return doc;

  const out: BlockNode[] = [];
  let buffer: BlockNode[] = [];
  let title: string | undefined;
  let showTitle = false;
  let open = false;

  const flush = (): void => {
    if (!open) return;
    out.push({
      type: "section",
      attrs: { showTitle, ...(title !== undefined ? { title } : {}) },
      content: buffer.length > 0 ? buffer : [{ type: "paragraph" }],
    });
    buffer = [];
    title = undefined;
    showTitle = false;
    open = false;
  };

  for (const node of doc.content) {
    if (node.type === "section") {
      flush();
      out.push(node);
      continue;
    }
    if (node.type === "conditional_content") {
      flush();
      out.push(conditionalToSection(node));
      continue;
    }
    const category = getBlockCategory(node.type);
    if (category === "system" || category === "hybrid") {
      flush();
      out.push(node);
      continue;
    }
    // A plain-text heading starts a new titled section.
    if (node.type === "heading") {
      const text = headingPlainText(node);
      if (text !== null) {
        flush();
        title = text;
        showTitle = true;
        open = true;
        continue;
      }
    }
    // Text-structural blocks, inline media, and callouts make up a section
    // body; other editable blocks (divider, button, …) live standalone.
    if (isNormalizableSectionBodyKind(node.type)) {
      open = true;
      buffer.push(node);
      continue;
    }
    flush();
    out.push(node);
  }
  flush();

  const content =
    templateType === "briefing_page" &&
    !out.some((node) => node.type === "event_header")
      ? [eventHeaderNode(), ...out]
      : out;

  return { type: "doc", version: TEMPLATE_DOCUMENT_VERSION, content };
};

/** A heading's plain text, or null when it is empty or contains non-text nodes. */
const headingPlainText = (heading: HeadingNode): string | null => {
  const parts = heading.content ?? [];
  if (parts.length === 0) return null;
  if (!parts.every((node) => node.type === "text")) return null;
  const text = parts
    .map((node) => (node.type === "text" ? node.text : ""))
    .join("")
    .trim();
  return text.length > 0 ? text : null;
};

const conditionalToSection = (node: ConditionalContentNode): SectionNode => ({
  type: "section",
  attrs: { showTitle: false, visibility: node.attrs },
  content: node.content.filter((child) =>
    isNormalizableSectionBodyKind(child.type),
  ),
});

const eventHeaderNode = (): BlockNode => ({
  type: "event_header",
  attrs: eventHeaderConfigSchema.parse({}),
});

const isNormalizableSectionBodyKind = (kind: BlockNode["type"]): boolean =>
  kind !== "divider" && isSectionBodyKind(kind);
