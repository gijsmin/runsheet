import { type Node as TiptapNode, mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import {
  type DynamicBlockKind,
  DYNAMIC_BLOCK_CONFIG_SCHEMAS,
  dynamicBlockKinds,
} from "@runsheet/validation";
import { DynamicBlockView } from "../components/node-views";

type AttributeSpec = Record<string, { default: unknown }>;

const attributesFor = (kind: DynamicBlockKind): AttributeSpec => {
  // Default config (every dynamic config field carries a Zod default).
  const defaults = DYNAMIC_BLOCK_CONFIG_SCHEMAS[kind].parse({}) as Record<
    string,
    unknown
  >;
  const spec: AttributeSpec = {};
  for (const [field, value] of Object.entries(defaults)) {
    spec[field] = { default: value };
  }
  return spec;
};

const createDynamicNode = (kind: DynamicBlockKind) => {
  const attributes = attributesFor(kind);
  return Node.create({
    name: kind,
    group: "block",
    atom: true,
    selectable: true,
    addAttributes() {
      return attributes;
    },
    parseHTML() {
      return [{ tag: `div[data-dynamic-block="${kind}"]` }];
    },
    renderHTML({ HTMLAttributes }) {
      return [
        "div",
        mergeAttributes(HTMLAttributes, { "data-dynamic-block": kind }),
      ];
    },
    addNodeView() {
      return ReactNodeViewRenderer(DynamicBlockView);
    },
  });
};

/** All dynamic placeholder block node extensions (one per kind). */
export const dynamicBlockNodes: TiptapNode[] =
  dynamicBlockKinds.map(createDynamicNode);
