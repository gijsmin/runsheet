import type {
  ResolvedBlockNode,
  ResolvedButton,
  ResolvedInlineNode,
  TemplateRenderModel,
  TemplateRenderStyle,
} from "@runsheet/template-renderer";
import {
  buttonPresentation,
  calloutPalette,
  fileDownloadMetadataLabel,
  imagePresentation,
} from "@runsheet/template-renderer";
import type { CSSProperties, ReactNode } from "react";
import * as React from "react";
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Row,
  Section,
  Text,
} from "react-email";

const FONT_FAMILY =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

type EmailRenderContext = {
  compactText?: boolean;
};

const markedInline = (node: ResolvedInlineNode, key: number): ReactNode => {
  let content: ReactNode = node.text;
  for (const mark of node.marks ?? []) {
    if (mark.type === "link") {
      content = <Link href={mark.href}>{content}</Link>;
    } else {
      // No React Email primitives exist for inline emphasis tags.
      content = React.createElement(
        mark.type === "bold" ? "strong" : mark.type === "italic" ? "em" : "u",
        {
          style:
            mark.type === "underline"
              ? ({ textDecoration: "underline" } satisfies CSSProperties)
              : undefined,
        },
        content,
      );
    }
  }
  return <React.Fragment key={key}>{content}</React.Fragment>;
};

const InlineContent = ({
  nodes,
}: {
  nodes: ResolvedInlineNode[];
}): React.ReactElement => (
  <>{nodes.map((node, index) => markedInline(node, index))}</>
);

const ButtonBlock = ({
  block,
  style,
}: {
  block: ResolvedButton;
  style: TemplateRenderStyle;
}): React.ReactElement => {
  if (!block.href) {
    return (
      <Text style={{ margin: "0 0 14px", fontWeight: 600 }}>{block.label}</Text>
    );
  }

  const presentation = buttonPresentation(block, style.accentColor);
  const border =
    presentation.variant === "outline"
      ? `1px solid ${presentation.accentColor}`
      : presentation.variant === "soft"
        ? "1px solid #eff1f6"
        : `1px solid ${presentation.accentColor}`;
  const backgroundColor =
    presentation.variant === "outline"
      ? style.contentBackground
      : presentation.variant === "soft"
        ? "#eff1f6"
        : presentation.accentColor;

  return (
    <Section
      align={presentation.alignment}
      style={{
        margin: "6px 0 18px",
        ...(presentation.full ? { width: "100%" } : {}),
      }}
    >
      <Button
        href={block.href}
        style={{
          display: presentation.full ? "block" : "inline-block",
          width: presentation.full ? "100%" : undefined,
          boxSizing: "border-box",
          padding: "12px 20px",
          color: presentation.textColor,
          backgroundColor,
          border,
          fontWeight: 600,
          textDecoration: "none",
          textAlign: "center",
          borderRadius: "6px",
          fontFamily: FONT_FAMILY,
        }}
      >
        {block.label}
      </Button>
    </Section>
  );
};

const ImageBlock = ({
  block,
}: {
  block: Extract<ResolvedBlockNode, { type: "image" }>;
}): React.ReactElement => {
  const presentation = imagePresentation(block);
  return (
    <Section
      align={presentation.alignment}
      style={{
        margin: "0 0 14px",
        ...(presentation.full ? { width: "100%" } : {}),
      }}
    >
      <Img
        src={block.url}
        alt={block.alt ?? ""}
        style={{
          display: "block",
          maxWidth: "100%",
          ...(presentation.width ? { width: `${presentation.width}px` } : {}),
          ...(presentation.full ? { width: "100%" } : {}),
          borderRadius: "6px",
        }}
      />
    </Section>
  );
};

const fileDownloadLabel = (
  block: Extract<ResolvedBlockNode, { type: "file_download" }>,
): string => block.label ?? block.name ?? block.url;

const FileDownloadBlock = ({
  block,
  style,
}: {
  block: Extract<ResolvedBlockNode, { type: "file_download" }>;
  style: TemplateRenderStyle;
}): React.ReactElement => {
  const metadata = fileDownloadMetadataLabel(block);
  return (
    <Section style={{ margin: "0 0 14px" }}>
      <Text style={{ margin: 0 }}>
        <Link href={block.url} style={{ color: style.accentColor }}>
          {fileDownloadLabel(block)}
        </Link>
      </Text>
      {metadata ? (
        <Text
          style={{
            margin: "2px 0 0",
            color: style.mutedTextColor,
            fontSize: "12px",
          }}
        >
          {metadata}
        </Text>
      ) : null}
    </Section>
  );
};

const EventHeaderLines = ({
  block,
}: {
  block: Extract<ResolvedBlockNode, { type: "event_header" }>;
}): React.ReactElement => (
  <>
    {[block.title, block.date, block.location]
      .filter((value): value is string => Boolean(value))
      .map((value) => (
        <Text
          key={value}
          style={{
            margin: 0,
            color: block.textColor,
            fontWeight: 600,
            lineHeight: 1.4,
          }}
        >
          {value}
        </Text>
      ))}
  </>
);

const EventHeaderBlock = ({
  block,
}: {
  block: Extract<ResolvedBlockNode, { type: "event_header" }>;
}): React.ReactElement =>
  block.bannerImage ? (
    <Section style={{ margin: "-28px -28px 18px" }}>
      <Img
        src={block.bannerImage.url}
        alt={block.bannerImage.alt ?? ""}
        style={{
          display: "block",
          width: "100%",
          maxWidth: "100%",
          height: "auto",
          borderRadius: 0,
          objectFit: block.bannerImage.objectFit,
          objectPosition: block.bannerImage.position,
        }}
      />
      <Section style={{ padding: "12px 28px 0" }}>
        <EventHeaderLines block={block} />
      </Section>
    </Section>
  ) : (
    <Section
      style={{
        margin: "-28px -28px 18px",
        background: block.backgroundColor,
      }}
    >
      <Section style={{ padding: "18px 28px" }}>
        <EventHeaderLines block={block} />
      </Section>
    </Section>
  );

const AttendeeDetailsBlock = ({
  block,
  style,
}: {
  block: Extract<ResolvedBlockNode, { type: "attendee_details" }>;
  style: TemplateRenderStyle;
}): React.ReactElement => {
  const pad = "4px";
  return (
    <Section style={{ margin: "0 0 14px" }}>
      {block.heading ? (
        <Text
          style={{
            fontWeight: 600,
            color: style.textColor,
            margin: "0 0 6px",
          }}
        >
          {block.heading}
        </Text>
      ) : null}
      <Section style={{ width: "100%" }}>
        {block.rows.map((row) => (
          <Row key={`${row.label}:${row.value}`}>
            <Column
              style={{
                padding: `${pad} 12px ${pad} 0`,
                color: style.mutedTextColor,
                verticalAlign: "top",
              }}
            >
              {row.label}
            </Column>
            <Column style={{ padding: `${pad} 0` }}>{row.value}</Column>
          </Row>
        ))}
      </Section>
    </Section>
  );
};

const Blocks = ({
  blocks,
  style,
  context = {},
}: {
  blocks: ResolvedBlockNode[];
  style: TemplateRenderStyle;
  context?: EmailRenderContext;
}): React.ReactElement => (
  <>
    {blocks.map((block, index) => (
      <EmailBlock key={index} block={block} style={style} context={context} />
    ))}
  </>
);

/** Renders one resolved block to email-safe React Email markup. */
const EmailBlock = ({
  block,
  style,
  context = {},
}: {
  block: ResolvedBlockNode;
  style: TemplateRenderStyle;
  context?: EmailRenderContext;
}): React.ReactElement | null => {
  switch (block.type) {
    case "paragraph":
      return (
        <Text
          style={
            context.compactText
              ? {
                  margin: 0,
                  color: style.mutedTextColor,
                  fontSize: "14px",
                  lineHeight: 1.55,
                }
              : { margin: "0 0 14px" }
          }
        >
          <InlineContent nodes={block.content} />
        </Text>
      );
    case "heading":
      return (
        <Heading
          as={block.level === 2 ? "h2" : "h3"}
          style={{
            margin: context.compactText ? "0 0 3px" : "0 0 12px",
            fontSize: context.compactText
              ? "14px"
              : block.level === 2
                ? "20px"
                : "16px",
            fontWeight: 600,
            lineHeight: 1.35,
          }}
        >
          <InlineContent nodes={block.content} />
        </Heading>
      );
    case "bulletList":
      return (
        // React Email has no list primitives; semantic lists are safer than fake bullet text here.
        <ul style={{ margin: "0 0 14px", paddingLeft: "22px" }}>
          {block.content.map((item, index) => (
            <li key={index} style={{ margin: "0 0 6px" }}>
              <Blocks blocks={item.content} style={style} context={context} />
            </li>
          ))}
        </ul>
      );
    case "orderedList":
      return (
        // React Email has no list primitives; semantic lists are safer than fake numbered text here.
        <ol style={{ margin: "0 0 14px", paddingLeft: "22px" }}>
          {block.content.map((item, index) => (
            <li key={index} style={{ margin: "0 0 6px" }}>
              <Blocks blocks={item.content} style={style} context={context} />
            </li>
          ))}
        </ol>
      );
    case "listItem":
      return <Blocks blocks={block.content} style={style} context={context} />;
    case "callout": {
      const palette = calloutPalette(block.tone);
      const icon =
        block.tone === "success" ? "✓" : block.tone === "info" ? "i" : "!";
      return (
        <Section
          style={{
            width: "100%",
            margin: "0 0 14px",
            background: palette.background,
            border: `1px solid ${palette.border}`,
            borderRadius: "10px",
          }}
        >
          <Row>
            <Column
              style={{
                width: "20px",
                padding: "15px 0 15px 17px",
                verticalAlign: "top",
              }}
            >
              <Text
                style={{
                  margin: 0,
                  color: palette.icon,
                  fontWeight: 700,
                  lineHeight: "20px",
                  textAlign: "center",
                }}
              >
                {icon}
              </Text>
            </Column>
            <Column
              style={{
                padding: "15px 17px 15px 13px",
                verticalAlign: "top",
              }}
            >
              <Blocks
                blocks={block.content}
                style={style}
                context={{ ...context, compactText: true }}
              />
            </Column>
          </Row>
        </Section>
      );
    }
    case "button":
    case "email_button":
      return <ButtonBlock block={block} style={style} />;
    case "divider":
      return (
        <Hr
          style={{
            border: "none",
            borderTop: `1px solid ${style.borderColor}`,
            margin: "18px 0",
          }}
        />
      );
    case "image":
      return <ImageBlock block={block} />;
    case "event_header":
      return <EventHeaderBlock block={block} />;
    case "file_download":
      return <FileDownloadBlock block={block} style={style} />;
    case "link_block":
    case "map_link":
      return (
        <Text style={{ margin: "0 0 14px" }}>
          <Link href={block.href} style={{ color: style.accentColor }}>
            {block.label ?? block.href}
          </Link>
        </Text>
      );
    case "attendee_details":
      return <AttendeeDetailsBlock block={block} style={style} />;
    default:
      return null;
  }
};

export const AttendeeEmailDocument = ({
  model,
}: {
  model: TemplateRenderModel;
}): React.ReactElement => {
  const s = model.style;
  return (
    <Html>
      <Head>
        {/* No React Email primitive exists for these document metadata tags. */}
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Body
        style={{
          margin: 0,
          padding: "24px",
          background: s.pageBackground,
        }}
      >
        <Container
          style={{
            width: "100%",
            maxWidth: `${s.contentWidth}px`,
            margin: "0 auto",
            background: s.contentBackground,
            border: `1px solid ${s.borderColor}`,
            borderRadius: `${s.cardRadius}px`,
          }}
        >
          <Section
            style={{
              padding: "28px",
              color: s.textColor,
              fontFamily: FONT_FAMILY,
              fontSize: "14px",
              lineHeight: 1.6,
            }}
          >
            <Blocks blocks={model.content} style={s} />
          </Section>
        </Container>
      </Body>
    </Html>
  );
};
