import React from "react";
import { Column, Container, Row, Section, Text } from "react-email";
import { colors, fontFamily, radii, sizing } from "../theme";

/**
 * Logo lockup that sits ABOVE the main card on the app-coloured outer page.
 * The "A" mark is a 22px solid square in textPrimary with a 6px radius.
 * We render it as a coloured table cell rather than an <Img> so we don't ship
 * an asset just for a square. The wordmark sits to its right, vertically
 * centred via `vertical-align: middle`.
 */
export const Header = (): React.ReactElement => (
  <Container
    className="eml-header"
    style={{
      maxWidth: sizing.cardMaxWidth,
      margin: "0 auto 16px auto",
      padding: 0,
    }}
  >
    <Row>
      <Column
        style={{
          width: sizing.logoSquare,
          paddingRight: "10px",
          verticalAlign: "middle",
        }}
      >
        <Section
          style={{
            width: sizing.logoSquare,
            height: sizing.logoSquare,
            backgroundColor: colors.textPrimary,
            borderRadius: radii.logo,
            display: "block",
            fontSize: 0,
            lineHeight: 0,
          }}
        >
          &nbsp;
        </Section>
      </Column>
      <Column style={{ verticalAlign: "middle" }}>
        <Text
          style={{
            margin: 0,
            fontFamily,
            fontSize: "14px",
            fontWeight: 600,
            lineHeight: 1,
            letterSpacing: "-0.005em",
            color: colors.textPrimary,
          }}
        >
          Runsheet
        </Text>
      </Column>
    </Row>
  </Container>
);
