import type { ReactNode } from "react";
import type {
  ResolvedBlockNode,
  ResolvedButton,
  ResolvedListItem,
} from "../model";
import {
  buttonPresentation,
  templateBlockGapClass,
  templateTitleContentGapClass,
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
            className="flex flex-col gap-1"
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
      return (
        <EventHeader
          node={block}
          blockSpacing={context.blockSpacing ?? "regular"}
        />
      );
    case "file_download":
      return <FileDownload node={block} />;
    case "link_block":
    case "map_link":
      return <LinkRow node={block} />;
    case "attendee_details":
      return <AttendeeDetails node={block} />;
    case "dynamic_block":
      return null;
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
  const nodes = content.filter((node) => node.type !== "dynamic_block");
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
      rendered.push(wrapBlock(group, index, afterTitle, context));
      index = buttonIndex - 1;
      continue;
    }
    rendered.push(
      wrapBlock(
        renderBlock(node, context, { isFirst: index === 0 }),
        index,
        afterTitle,
        context,
      ),
    );
  }
  return (
    <div
      className={
        className ??
        cx(
          "flex flex-col",
          templateBlockGapClass(context.blockSpacing ?? "regular"),
        )
      }
    >
      {rendered}
    </div>
  );
};

const wrapBlock = (
  element: ReactNode,
  key: number,
  afterTitle: boolean,
  context: RenderBlockContext,
) =>
  afterTitle ? (
    <div
      className={templateTitleContentGapClass(
        context.blockSpacing ?? "regular",
      )}
      key={key}
    >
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
