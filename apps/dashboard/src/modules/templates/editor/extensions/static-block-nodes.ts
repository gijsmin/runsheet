import { mergeAttributes, Node, type Node as TiptapNode } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import {
  ButtonBlockView,
  CalloutBlockView,
  DividerBlockView,
  FileDownloadBlockView,
  ImageBlockView,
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
    return { fileId: { default: "" }, alt: { default: null } };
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

/** All static custom block node extensions. */
export const staticBlockNodes: TiptapNode[] = [
  CalloutNode,
  createButtonNode("button"),
  createButtonNode("email_button"),
  createButtonNode("order_button"),
  DividerNode,
  ImageNode,
  FileDownloadNode,
  MapLinkNode,
];
