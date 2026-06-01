import type { ReactNode } from "react";
import * as React from "react";
import { Column, Row, Section } from "react-email";

/**
 * Renders two CTAs as a single table row so they sit on the same line on
 * desktop. Each button cell shrinks to its content via `width: 1px` (the
 * classic email-safe trick: browsers expand cells to fit content when a
 * sibling absorbs the slack). A trailing spacer cell with `width: 100%`
 * takes the remaining table width so the buttons stay snug together.
 *
 * Mobile rules in styles/mobile.ts collapse each cell to display:block and
 * hide the spacer so the buttons stack with the primary on top.
 */
export const ButtonGroup = ({
  children,
}: {
  children: ReactNode;
}): React.ReactElement => {
  const items = Array.isArray(children) ? children : [children];
  return (
    <Section className="eml-btn-group" style={{ margin: "8px 0 20px 0" }}>
      <Row>
        {items.map((child, i) => (
          <Column
            key={i}
            className="eml-btn-group-cell"
            style={{
              width: "1px",
              whiteSpace: "nowrap",
              paddingRight: i < items.length - 1 ? "10px" : "0",
              verticalAlign: "middle",
            }}
          >
            {child}
          </Column>
        ))}
        <Column className="eml-btn-group-spacer" style={{ width: "100%" }}>
          &nbsp;
        </Column>
      </Row>
    </Section>
  );
};
