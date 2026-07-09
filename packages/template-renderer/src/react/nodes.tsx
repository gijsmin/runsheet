import type { ReactNode } from "react";
import type {
  ResolvedBlockNode,
  ResolvedButton,
  ResolvedListItem,
} from "../model";
import {
  buttonPresentation,
  TEMPLATE_BLOCK_GAP_CLASS,
  TEMPLATE_TITLE_CONTENT_GAP_CLASS,
} from "../presentation";
import { AttendeeDetails } from "./blocks/attendee-detail";
import { ButtonBlock } from "./blocks/button";
import { Callout } from "./blocks/callout";
import { EventHeader } from "./blocks/event-header";
import { FileDownload } from "./blocks/file-download";
import { Heading, isPageTitle } from "./blocks/heading";
import { ImageBlock } from "./blocks/image";
import { LinkRow } from "./blocks/link";
import { ListBlock } from "./blocks/list";
import { Paragraph } from "./blocks/paragraph";
import { cx } from "./cx";
import type { RenderBlockContext } from "./types";

/** Human labels for typed placeholders (spec 0032 order_page functional blocks). */
const DYNAMIC_BLOCK_LABELS: Record<string, string> = {
  order_header: "Order header",
  order_attendee_entry: "Crew entry",
  order_attendee_overview: "Crew overview",
  order_item_requests: "Item requests",
  order_submit: "Submit",
  order_change_requests: "Change requests",
};

/**
 * Labeled static stand-in for a typed placeholder block. Consumers that
 * hydrate placeholders with real components (the 0033 portal) map the node
 * before it reaches this default renderer; the internal preview keeps the
 * stand-in.
 */
const DynamicBlockPlaceholder = ({ kind }: { kind: string }) => (
  <div className="rounded-md border border-black/15 border-dashed px-4 py-5 text-center">
    <p className="m-0 font-medium text-black/60 text-sm">
      {DYNAMIC_BLOCK_LABELS[kind] ?? kind}
    </p>
    <p className="m-0 mt-1 text-black/40 text-xs">
      Filled in on the partner portal
    </p>
  </div>
);

const List = ({
  ordered,
  items,
  context,
}: {
  ordered: boolean;
  items: ResolvedListItem[];
  context: RenderBlockContext;
}) => {
  const body = items.map((item, index) => (
    <li key={index}>
      <Blocks
        content={item.content}
        className="flex flex-col gap-1"
        context={context}
      />
    </li>
  ));
  return <ListBlock ordered={ordered}>{body}</ListBlock>;
};

/** Renders one resolved block node with a switch over the model kind. */
export const renderBlock = (
  block: ResolvedBlockNode,
  context: RenderBlockContext,
  options: { isFirst?: boolean } = {},
) => {
  switch (block.type) {
    case "paragraph":
      return <Paragraph node={block} muted={context.mutedText === true} />;
    case "heading":
      return <Heading node={block} compact={context.compactText === true} />;
    case "bulletList":
      return <List ordered={false} items={block.content} context={context} />;
    case "orderedList":
      return <List ordered items={block.content} context={context} />;
    case "listItem":
      return <Blocks content={block.content} context={context} />;
    case "callout":
      return (
        <Callout node={block}>
          <Blocks
            content={block.content}
            className="flex flex-col gap-2"
            context={{ ...context, compactText: true, mutedText: true }}
          />
        </Callout>
      );
    case "button":
    case "email_button":
      return <ButtonBlock node={block} />;
    case "divider":
      return <hr className="my-2 h-px border-0 bg-border" />;
    case "image":
      return <ImageBlock node={block} isFirst={options.isFirst === true} />;
    case "event_header":
      return <EventHeader node={block} />;
    case "file_download":
      return <FileDownload node={block} />;
    case "link_block":
    case "map_link":
      return <LinkRow node={block} />;
    case "attendee_details":
      return <AttendeeDetails node={block} />;
    case "dynamic_block":
      return <DynamicBlockPlaceholder kind={block.kind} />;
    default:
      return null;
  }
};

export const Blocks = ({
  content,
  className,
  context,
}: {
  content: ResolvedBlockNode[];
  className?: string;
  context: RenderBlockContext;
}) => {
  const nodes = content;
  const rendered = [];
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index];
    if (!node) continue;
    const previous = nodes[index - 1];
    const afterTitle =
      previous?.type === "heading" && isPageTitle(previous) === false;
    if (isActionButton(node)) {
      const buttons: ResolvedButton[] = [];
      let buttonIndex = index;
      while (buttonIndex < nodes.length) {
        const button = nodes[buttonIndex];
        if (!isActionButton(button)) break;
        buttons.push(button);
        buttonIndex++;
      }
      const group = (
        <div className={buttonGroupClass(buttons)}>
          {buttons.map((button, actionIndex) => (
            <ButtonBlock node={button} key={actionIndex} />
          ))}
        </div>
      );
      rendered.push(wrapBlock(group, index, afterTitle));
      index = buttonIndex - 1;
      continue;
    }
    rendered.push(
      wrapBlock(
        renderBlock(node, context, { isFirst: index === 0 }),
        index,
        afterTitle,
      ),
    );
  }
  return (
    <div className={className ?? cx("flex flex-col", TEMPLATE_BLOCK_GAP_CLASS)}>
      {rendered}
    </div>
  );
};

const wrapBlock = (element: ReactNode, key: number, afterTitle: boolean) =>
  afterTitle ? (
    <div className={TEMPLATE_TITLE_CONTENT_GAP_CLASS} key={key}>
      {element}
    </div>
  ) : (
    <div key={key}>{element}</div>
  );

const isActionButton = (
  node: ResolvedBlockNode | undefined,
): node is ResolvedButton =>
  Boolean(
    node &&
      (node.type === "button" || node.type === "email_button") &&
      node.style !== "link",
  );

const buttonGroupClass = (buttons: ResolvedButton[]): string => {
  const alignment = buttons[0]
    ? buttonPresentation(buttons[0]).alignment
    : "left";
  switch (alignment) {
    case "center":
      return "flex flex-col gap-3 md:flex-row md:flex-wrap md:justify-center";
    case "right":
      return "flex flex-col gap-3 md:flex-row md:flex-wrap md:justify-end";
    default:
      return "flex flex-col gap-3 md:flex-row md:flex-wrap";
  }
};
