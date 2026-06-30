import type { SectionNode } from "@runsheet/validation";

/**
 * A fresh editable rich-text section: titled, shown, visible to everyone (no
 * visibility rule), with a single empty paragraph body. This is the only block
 * the editor inserts — `+ Add section` creates one directly (no add menu). The
 * caller passes the localized default title (copy stays out of this helper).
 */
export const createSectionNode = (title: string): SectionNode => ({
  type: "section",
  attrs: { title, showTitle: true },
  content: [{ type: "paragraph" }],
});
