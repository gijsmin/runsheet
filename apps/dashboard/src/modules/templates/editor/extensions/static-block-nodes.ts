import { CONDITIONAL_RULE_VERSION } from "@runsheet/validation";
import { mergeAttributes, Node, type Node as TiptapNode } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import {
  ButtonBlockView,
  CalloutBlockView,
  ConditionalBlockView,
  DividerBlockView,
  FileDownloadBlockView,
  ImageBlockView,
  LinkBlockView,
  MapLinkBlockView,
} from "../components/node-views";

const CalloutNode = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { tone: { default: "info" } };
  },
  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-callout": "" }), 0];
  },
  addNodeView() {
    return ReactNodeViewRenderer(CalloutBlockView);
  },
});

/**
 * Conditional ("visibility rule") container: wraps other blocks and stores the
 * rules that govern whether they show at render time (definitions only — never
 * resolved here). A real container (not an atom) so its body stays editable;
 * `defining` + `isolating` keep the header intact and cursor navigation sane.
 */
const ConditionalContentNode = Node.create({
  name: "conditional_content",
  group: "block",
  content: "block+",
  defining: true,
  isolating: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      version: { default: CONDITIONAL_RULE_VERSION },
      logic: { default: "all" },
      conditions: { default: [] },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-conditional]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-conditional": "" }),
      0,
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ConditionalBlockView);
  },
});

const createButtonNode = (name: "button" | "email_button" | "order_button") =>
  Node.create({
    name,
    group: "block",
    atom: true,
    selectable: true,
    addAttributes() {
      return {
        label: { default: "Button" },
        style: { default: "primary" },
        href: { default: null },
        variableHref: { default: null },
      };
    },
    parseHTML() {
      return [{ tag: `div[data-block="${name}"]` }];
    },
    renderHTML({ HTMLAttributes }) {
      return ["div", mergeAttributes(HTMLAttributes, { "data-block": name })];
    },
    addNodeView() {
      return ReactNodeViewRenderer(ButtonBlockView);
    },
  });

const DividerNode = Node.create({
  name: "divider",
  group: "block",
  atom: true,
  selectable: true,
  parseHTML() {
    return [{ tag: "hr[data-divider]" }];
  },
  renderHTML() {
    return ["hr", { "data-divider": "" }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(DividerBlockView);
  },
});

const ImageNode = Node.create({
  name: "image",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      fileId: { default: "" },
      alt: { default: null },
      width: { default: null },
      widthMode: { default: "normal" },
      alignment: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-block='image']" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-block": "image" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageBlockView);
  },
});

const FileDownloadNode = Node.create({
  name: "file_download",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return { fileId: { default: "" }, label: { default: null } };
  },
  parseHTML() {
    return [{ tag: "div[data-block='file_download']" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-block": "file_download" }),
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(FileDownloadBlockView);
  },
});

const MapLinkNode = Node.create({
  name: "map_link",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return { href: { default: "" }, label: { default: null } };
  },
  parseHTML() {
    return [{ tag: "div[data-block='map_link']" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-block": "map_link" }),
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(MapLinkBlockView);
  },
});

const LinkBlockNode = Node.create({
  name: "link_block",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return { href: { default: "" }, label: { default: null } };
  },
  parseHTML() {
    return [{ tag: "div[data-block='link_block']" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-block": "link_block" }),
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(LinkBlockView);
  },
});

/** All static custom block node extensions. */
export const staticBlockNodes: TiptapNode[] = [
  CalloutNode,
  ConditionalContentNode,
  createButtonNode("button"),
  createButtonNode("email_button"),
  createButtonNode("order_button"),
  DividerNode,
  ImageNode,
  FileDownloadNode,
  MapLinkNode,
  LinkBlockNode,
];
