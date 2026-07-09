import type {
  Event,
  OrderRow,
  Partner,
  Repositories,
} from "@runsheet/database";
import type {
  ResolvedBlockNode,
  ResolvedInlineNode,
  ResolvedListItem,
  ResolvedMark,
  TemplateRenderModel,
} from "@runsheet/template-renderer";
import type { BlockNode, InlineNode } from "@runsheet/validation";
import {
  type DynamicBlockKind,
  formatOrderDisplayCode,
  isSafeHref,
  isVariableAllowedForType,
  type TemplateStyleConfiguration,
  validateAgainstTemplateDefinition,
} from "@runsheet/validation";
import type { StorageProvider } from "@/core/storage/storage.types";
import { resolveTemplateMedia } from "@/modules/briefing/render/media";
import { resolveTemplateRenderStyle } from "@/modules/briefing/render/resolve-style";

/**
 * The order-context bag order variables resolve from (spec 0032 §Template
 * Model): order, partner name, and event basics — never attendee PII. Live
 * rows always come from the portal view model at render time (0033), not from
 * template resolution.
 */
export type OrderRenderData = {
  order: OrderRow;
  partner: Partner;
  event: Event;
};

export type RenderOrderTemplateResult =
  | { status: "ok"; model: TemplateRenderModel }
  | { status: "missing_required_block"; message: string }
  | { status: "invalid_content"; message: string };

type RenderDeps = {
  repos: Pick<Repositories, "files">;
  storage: StorageProvider;
  data: OrderRenderData;
};

const formatDeadline = (deadlineAt: Date | null, timezone: string): string => {
  if (!deadlineAt) return "";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timezone,
    }).format(deadlineAt);
  } catch {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    }).format(deadlineAt);
  }
};

/** Resolves one `order_page`/`order_email` variable reference to display text. */
export const resolveOrderVariable = (
  ref: { scope: string; key: string },
  data: OrderRenderData,
): string => {
  if (!isVariableAllowedForType(ref.scope, ref.key, "order_page")) return "";
  switch (`${ref.scope}.${ref.key}`) {
    case "event.name":
      return data.event.name ?? "";
    case "event.location":
      return data.event.location ?? "";
    case "order.displayCode":
      return formatOrderDisplayCode(data.order.displayNumber);
    case "order.deadline":
      return formatDeadline(data.order.deadlineAt, data.event.timezone);
    case "partner.name":
      return data.partner.name ?? "";
    default:
      return "";
  }
};

const resolveMarks = (
  marks: Extract<InlineNode, { type: "text" }>["marks"],
): ResolvedMark[] | undefined => {
  if (!marks) return undefined;
  const out: ResolvedMark[] = [];
  for (const mark of marks) {
    if (mark.type === "link") {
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
  data: OrderRenderData,
): ResolvedInlineNode[] => {
  if (!nodes) return [];
  const out: ResolvedInlineNode[] = [];
  for (const node of nodes) {
    if (node.type === "text") {
      const marks = resolveMarks(node.marks);
      out.push({ type: "text", text: node.text, ...(marks ? { marks } : {}) });
    } else {
      const text = resolveOrderVariable(node.attrs, data);
      if (text) out.push({ type: "text", text, variable: true });
    }
  }
  return out;
};

const ORDER_PLACEHOLDER_KINDS: ReadonlySet<string> = new Set([
  "order_header",
  "order_attendee_entry",
  "order_attendee_overview",
  "order_item_requests",
  "order_submit",
  "order_change_requests",
]);

const resolveBlock = async (
  node: BlockNode,
  deps: RenderDeps,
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
      return resolveBlocks(node.content, deps);
    case "callout":
      return [
        {
          type: "callout",
          tone: node.attrs.tone,
          content: await resolveBlocks(node.content, deps),
        },
      ];
    case "button": {
      const href =
        node.attrs.href && isSafeHref(node.attrs.href) ? node.attrs.href : null;
      return [
        {
          type: "button",
          label: node.attrs.label,
          style: node.attrs.style,
          href,
          variant: node.attrs.variant ?? null,
          alignment: node.attrs.alignment ?? null,
          widthMode: node.attrs.widthMode ?? null,
          accentColor: node.attrs.accentColor ?? null,
        },
      ];
    }
    case "divider":
      return [{ type: "divider" }];
    case "image": {
      const media = await resolveTemplateMedia(deps.repos, deps.storage, {
        fileId: node.attrs.fileId,
        eventId: data.event.id,
      });
      if (!media) return [];
      return [
        {
          type: "image",
          url: media.url,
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
        eventId: data.event.id,
      });
      if (!media) return [];
      return [
        {
          type: "file_download",
          url: media.url,
          label: node.attrs.label ?? null,
          name: media.name,
          mimeType: media.mimeType,
          sizeBytes: media.sizeBytes,
        },
      ];
    }
    case "section": {
      // Order pages have no visibility rules (spec 0032): sections always render.
      const out: ResolvedBlockNode[] = [];
      const title = node.attrs.title?.trim();
      if (node.attrs.showTitle && title) {
        out.push({
          type: "heading",
          level: 2,
          content: [{ type: "text", text: title }],
        });
      }
      out.push(...(await resolveBlocks(node.content, deps)));
      return out;
    }
    default: {
      // The six functional kinds emit typed placeholders + config; 0033
      // hydrates them with portal components, the internal preview renders
      // labeled stand-ins. Anything else is not valid order_page content.
      if (ORDER_PLACEHOLDER_KINDS.has(node.type)) {
        const attrs = (node as { attrs?: unknown }).attrs;
        return [
          {
            type: "dynamic_block",
            kind: node.type as DynamicBlockKind,
            config:
              attrs && typeof attrs === "object"
                ? (attrs as Record<string, unknown>)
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
  deps: RenderDeps,
): Promise<ResolvedBlockNode[]> => {
  const out: ResolvedBlockNode[] = [];
  for (const node of nodes) {
    out.push(...(await resolveBlock(node, deps)));
  }
  return out;
};

/**
 * Resolves an `order_page` template to the shared typed-node render model
 * (spec 0032 §Template Model; the 0033 portal and the internal
 * preview-as-order consume the same resolution). Display blocks resolve
 * variables + media; the six functional blocks arrive as typed placeholders.
 */
export const renderOrderTemplate = async (
  deps: Omit<RenderDeps, "data"> & {
    template: {
      content: unknown;
      styleConfiguration?: TemplateStyleConfiguration | null | undefined;
    };
    data: OrderRenderData;
  },
): Promise<RenderOrderTemplateResult> => {
  const validation = validateAgainstTemplateDefinition(
    deps.template.content,
    "order_page",
  );
  if (!validation.success) {
    return validation.error.code === "MISSING_REQUIRED_BLOCK"
      ? { status: "missing_required_block", message: validation.error.message }
      : { status: "invalid_content", message: validation.error.message };
  }

  const content = await resolveBlocks(validation.document.content, {
    repos: deps.repos,
    storage: deps.storage,
    data: deps.data,
  });
  return {
    status: "ok",
    model: {
      type: "doc",
      content,
      style: resolveTemplateRenderStyle(
        deps.template.styleConfiguration ?? null,
      ),
    },
  };
};
