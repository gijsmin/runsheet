/**
 * Consumer-side mirror of the API's `TemplateRenderModel` (the resolved, safe
 * render contract from `apps/api/.../briefing/render/model.ts`). The preview
 * query returns it through the JSON scalar, so the dashboard declares its own
 * type (mirroring `apps/external`'s pattern). Consolidating these mirrors into a
 * shared package is a follow-up.
 */

export type RenderedMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "underline" }
  | { type: "link"; href: string };

export type RenderedText = {
  type: "text";
  text: string;
  marks?: RenderedMark[];
  variable?: boolean;
};

export type RenderedStyle = {
  pageBackground: string;
  contentBackground: string;
  accentColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  contentWidth: number;
  cardRadius: number;
};

export type AttendeeDetailRow = { label: string; value: string };
export type AssignedItemRow = {
  quantity: number;
  name: string;
  note?: string;
  status?: string;
};
export type AssignedItemGroup = { label: string; items: AssignedItemRow[] };

export type RenderedListItem = { type: "listItem"; content: RenderedBlock[] };

export type RenderedBlock =
  | { type: "paragraph"; content: RenderedText[] }
  | { type: "heading"; level: 2 | 3; content: RenderedText[] }
  | { type: "bulletList"; content: RenderedListItem[] }
  | { type: "orderedList"; content: RenderedListItem[] }
  | { type: "listItem"; content: RenderedBlock[] }
  | { type: "callout"; tone: string; content: RenderedBlock[] }
  | {
      type: "button" | "email_button";
      label: string;
      style: string;
      href: string | null;
      variant: string | null;
      alignment: string | null;
      widthMode: string | null;
      accentColor: string | null;
    }
  | { type: "divider" }
  | {
      type: "image";
      url: string;
      alt: string | null;
      width: number | null;
      widthMode: string | null;
      alignment: string | null;
    }
  | { type: "file_download"; url: string; label: string | null }
  | { type: "link_block" | "map_link"; href: string; label: string | null }
  | {
      type: "attendee_details";
      heading: string | null;
      density: string;
      rows: AttendeeDetailRow[];
    }
  | { type: "assigned_items"; groups: AssignedItemGroup[] }
  | { type: "dynamic_block"; kind: string; config: Record<string, unknown> };

export type TemplateRenderModel = {
  type: "doc";
  style: RenderedStyle;
  content: RenderedBlock[];
};
