import type { Repositories } from "@runsheet/database";
import {
  type BlockNode,
  DYNAMIC_BLOCK_CONFIG_SCHEMAS,
  type DynamicBlockKind,
  dynamicBlockKinds,
  type InlineNode,
  isSafeHref,
  type Mark,
  type TemplateDocument,
  type VariableReference,
} from "@runsheet/validation";
import type { StorageProvider } from "@/core/storage/storage.types";
import type { BriefingData } from "./briefing-data";
import { evaluateConditional } from "./evaluate-condition";
import { resolveTemplateMedia } from "./media";
import type {
  BriefingModel,
  ResolvedBlockNode,
  ResolvedInlineNode,
  ResolvedListItem,
  ResolvedMark,
} from "./model";
import { resolveBriefingVariable } from "./resolve-variables";

export type BuildModelDeps = {
  repos: Pick<Repositories, "files">;
  storage: StorageProvider;
  data: BriefingData;
  eventId: string;
};

const isDynamicBlockKind = (type: string): type is DynamicBlockKind =>
  (dynamicBlockKinds as readonly string[]).includes(type);

const resolveMarks = (
  marks: Mark[] | undefined,
): ResolvedMark[] | undefined => {
  if (!marks) return undefined;
  const out: ResolvedMark[] = [];
  for (const mark of marks) {
    if (mark.type === "link") {
      // Re-check hrefs at render; an unsafe link mark is dropped (text kept).
      if (isSafeHref(mark.attrs.href))
        out.push({ type: "link", href: mark.attrs.href });
    } else {
      out.push({ type: mark.type });
    }
  }
  return out.length ? out : undefined;
};

const resolveInline = (
  nodes: InlineNode[] | undefined,
  data: BriefingData,
): ResolvedInlineNode[] => {
  if (!nodes) return [];
  const out: ResolvedInlineNode[] = [];
  for (const node of nodes) {
    if (node.type === "text") {
      const marks = resolveMarks(node.marks);
      out.push({ type: "text", text: node.text, ...(marks ? { marks } : {}) });
    } else {
      // variable → resolved text (empty values produce no node)
      const text = resolveBriefingVariable(node.attrs, data);
      if (text) out.push({ type: "text", text });
    }
  }
  return out;
};

const resolveHref = (
  attrs: {
    href?: string | undefined;
    variableHref?: VariableReference | undefined;
  },
  data: BriefingData,
): string | null => {
  const raw = attrs.variableHref
    ? resolveBriefingVariable(attrs.variableHref, data)
    : (attrs.href ?? "");
  return raw && isSafeHref(raw) ? raw : null;
};

const resolveBlock = async (
  node: BlockNode,
  deps: BuildModelDeps,
): Promise<ResolvedBlockNode[]> => {
  const { data } = deps;
  switch (node.type) {
    case "paragraph":
      return [
        { type: "paragraph", content: resolveInline(node.content, data) },
      ];
    case "heading":
      return [
        {
          type: "heading",
          level: node.attrs.level,
          content: resolveInline(node.content, data),
        },
      ];
    case "bulletList":
    case "orderedList": {
      const items: ResolvedListItem[] = [];
      for (const item of node.content) {
        items.push({
          type: "listItem",
          content: await resolveBlocks(item.content, deps),
        });
      }
      return [{ type: node.type, content: items }];
    }
    case "listItem":
      // Standalone listItem (lists handle their own items above) → flatten.
      return resolveBlocks(node.content, deps);
    case "callout":
      return [
        {
          type: "callout",
          tone: node.attrs.tone,
          content: await resolveBlocks(node.content, deps),
        },
      ];
    case "button":
    case "email_button":
      return [
        {
          type: node.type,
          label: node.attrs.label,
          style: node.attrs.style,
          href: resolveHref(node.attrs, data),
        },
      ];
    case "divider":
      return [{ type: "divider" }];
    case "image": {
      const media = await resolveTemplateMedia(deps.repos, deps.storage, {
        fileId: node.attrs.fileId,
        eventId: deps.eventId,
      });
      if (!media) return [];
      return [
        {
          type: "image",
          url: media.url,
          expiresAt: media.expiresAt,
          alt: node.attrs.alt ?? null,
          width: node.attrs.width ?? null,
          widthMode: node.attrs.widthMode ?? null,
          alignment: node.attrs.alignment ?? null,
        },
      ];
    }
    case "file_download": {
      const media = await resolveTemplateMedia(deps.repos, deps.storage, {
        fileId: node.attrs.fileId,
        eventId: deps.eventId,
      });
      if (!media) return [];
      return [
        {
          type: "file_download",
          url: media.url,
          expiresAt: media.expiresAt,
          label: node.attrs.label ?? null,
        },
      ];
    }
    case "map_link":
    case "link_block": {
      const href =
        node.attrs.href && isSafeHref(node.attrs.href) ? node.attrs.href : null;
      if (!href) return [];
      return [{ type: node.type, href, label: node.attrs.label ?? null }];
    }
    case "conditional_content":
      if (!evaluateConditional(node.attrs, data)) return []; // hidden → omitted
      return resolveBlocks(node.content, deps);
    default: {
      // Dynamic/smart blocks: emit the typed placeholder with validated config.
      // Per-kind data resolution lands in task 05.
      if (isDynamicBlockKind(node.type)) {
        const schema = DYNAMIC_BLOCK_CONFIG_SCHEMAS[node.type];
        const parsed = schema.safeParse(
          (node as { attrs?: unknown }).attrs ?? {},
        );
        return [
          {
            type: "dynamic_block",
            kind: node.type,
            config: parsed.success
              ? (parsed.data as Record<string, unknown>)
              : {},
          },
        ];
      }
      return [];
    }
  }
};

const resolveBlocks = async (
  nodes: BlockNode[],
  deps: BuildModelDeps,
): Promise<ResolvedBlockNode[]> => {
  const out: ResolvedBlockNode[] = [];
  for (const node of nodes) {
    out.push(...(await resolveBlock(node, deps)));
  }
  return out;
};

/**
 * Walks the validated `TemplateDocument` (same node kinds as the validator) and
 * produces the resolved, safe `BriefingModel` — variables substituted,
 * conditionals evaluated, media minted/dropped, dynamic blocks placeheld.
 */
export const buildBriefingModel = async (
  document: TemplateDocument,
  deps: BuildModelDeps,
): Promise<BriefingModel> => ({
  type: "doc",
  content: await resolveBlocks(document.content, deps),
});
