import { cn } from "@runsheet/ui/lib/utils";
import { mergeAttributes, Node } from "@tiptap/core";
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { CALLOUT_ICONS, calloutStyle, readCalloutTone } from "./callout-style";

const SectionCalloutView = (props: NodeViewProps) => {
  const tone = readCalloutTone(props.node.attrs.tone);
  const Icon = CALLOUT_ICONS[tone];
  const style = calloutStyle(tone);

  return (
    <NodeViewWrapper
      as="div"
      data-callout=""
      data-tone={tone}
      className={cn(
        "my-2 flex gap-[13px] rounded-[10px] border px-[17px] py-[15px]",
        props.selected && props.editor.isEditable
          ? "ring-1 ring-[color:var(--tpl-accent)]"
          : "",
      )}
      style={{
        backgroundColor: style.backgroundColor,
        borderColor: style.borderColor,
      }}
    >
      <Icon
        className="mt-px size-5 shrink-0"
        style={{ color: style.color }}
        aria-hidden="true"
      />
      <NodeViewContent
        className={cn(
          "min-w-0 flex-1",
          "[&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.55] [&_p]:text-[color:var(--tpl-muted)]",
          "[&_h2]:!m-0 [&_h2]:!text-sm [&_h2]:!font-semibold [&_h2]:!leading-[1.35]",
          "[&_h3]:!m-0 [&_h3]:!text-sm [&_h3]:!font-semibold [&_h3]:!leading-[1.35]",
          "[&>*+*]:!mt-[3px]",
        )}
      />
    </NodeViewWrapper>
  );
};

/** Alert/callout block inside a section rich-text body. */
export const SectionCalloutNode = Node.create({
  name: "callout",
  group: "block",
  // Text-structural blocks only — mirrors CALLOUT_BODY_KINDS in content
  // validation, so an image button/paste can't nest media inside an alert.
  content: "(paragraph|heading|bulletList|orderedList)+",
  defining: true,
  selectable: true,

  addAttributes() {
    return {
      tone: {
        default: "info",
        parseHTML: (element) =>
          readCalloutTone(element.getAttribute("data-tone")),
        renderHTML: (attrs: Record<string, unknown>) => ({
          "data-tone": readCalloutTone(attrs.tone),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-callout": "" }), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SectionCalloutView);
  },
});
