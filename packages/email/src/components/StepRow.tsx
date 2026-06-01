import * as React from "react";
import { Column, Row, Section, Text } from "react-email";
import { colors, fontFamily, typography } from "../theme";

/**
 * Numbered step row used by workspace-ready. The index ("01", "02", "03") sits
 * in its own narrow column in accent colour; title + description stack on the
 * right.
 */
export const StepRow = ({
  index,
  title,
  description,
}: {
  index: string;
  title: string;
  description: string;
}): React.ReactElement => (
  <Section style={{ margin: "0 0 14px 0" }}>
    <Row>
      <Column
        style={{
          width: "32px",
          paddingRight: "12px",
          verticalAlign: "top",
        }}
      >
        <Text
          style={{
            margin: 0,
            fontFamily,
            fontSize: "12px",
            fontWeight: 600,
            letterSpacing: "0.06em",
            lineHeight: 1.4,
            color: colors.accent,
          }}
        >
          {index}
        </Text>
      </Column>
      <Column style={{ verticalAlign: "top" }}>
        <Text
          style={{
            margin: 0,
            fontFamily,
            fontSize: typography.body.fontSize,
            fontWeight: 600,
            lineHeight: 1.4,
            color: colors.textPrimary,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            margin: "2px 0 0 0",
            fontFamily,
            fontSize: typography.subtitle.fontSize,
            lineHeight: typography.subtitle.lineHeight,
            color: colors.textSecondary,
          }}
        >
          {description}
        </Text>
      </Column>
    </Row>
  </Section>
);
