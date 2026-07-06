import { mergeAttributes, Node } from "@tiptap/core";

/**
 * The section editor's horizontal rule atom. It persists as the domain
 * `divider` node and renders a padded hit target around the visible line.
 */
export const SectionDividerNode = Node.create({
  name: "divider",
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,

  parseHTML() {
    return [{ tag: "div[data-divider]" }, { tag: "hr[data-divider]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-divider": "" }),
      ["hr"],
    ];
  },
});
