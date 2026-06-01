import type { CSSProperties, ReactNode } from "react";
import * as React from "react";
import { Column, Row, Section } from "react-email";
import { colors, fontFamily, radii } from "../theme";

type MetaRow = { label: string; value: ReactNode };

const cellBase: CSSProperties = {
  fontFamily,
  fontSize: "13px",
  lineHeight: 1.55,
  padding: "10px 16px",
  verticalAlign: "top",
};

/**
 * Two-column key/value table. 36% label column / 64% value column on desktop.
 * On mobile the rules in styles/mobile.ts collapse each `<td>` to block so the
 * label sits above its value with no awkward two-column squeeze.
 */
export const MetadataTable = ({
  rows,
}: {
  rows: MetaRow[];
}): React.ReactElement => (
  <Section
    style={{
      margin: "0 0 20px 0",
      backgroundColor: colors.subtleBg,
      border: `1px solid ${colors.borderSolid}`,
      borderRadius: radii.metadata,
      borderCollapse: "separate",
      overflow: "hidden",
    }}
  >
    {rows.map((row, i) => {
      const isLast = i === rows.length - 1;
      const borderBottom = isLast ? "none" : `1px solid ${colors.borderSolid}`;
      return (
        <Row key={i} className="eml-meta-row">
          <Column
            className="eml-meta-label"
            style={{
              ...cellBase,
              width: "36%",
              color: colors.textMuted,
              borderBottom,
            }}
          >
            {row.label}
          </Column>
          <Column
            className="eml-meta-value"
            style={{
              ...cellBase,
              color: colors.textPrimary,
              borderBottom,
            }}
          >
            {row.value}
          </Column>
        </Row>
      );
    })}
  </Section>
);
