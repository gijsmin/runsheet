/// <reference types="node" />

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  new URL("../../styles.css", import.meta.url),
  "utf8",
).replace(/\s+/g, " ");

describe("template page layout CSS", () => {
  it("uses the same card padding for document inset and hero bleed", () => {
    expect(css).toContain("--tpl-card-pad: 24px");
    expect(css).toContain("--tpl-flow-gap: var(--tpl-block-gap, 24px)");
    expect(css).toContain("padding: var(--tpl-card-pad)");
    expect(css).toContain("calc(-1 * var(--tpl-card-pad))");
    expect(css).toContain(
      "margin: calc(-1 * var(--tpl-card-pad)) calc(-1 * var(--tpl-card-pad)) calc(var(--tpl-card-pad) - var(--tpl-flow-gap))",
    );
  });

  it("keeps the gap below block titles independent from block spacing", () => {
    expect(css).toContain("--tpl-title-content-gap: 16px");
    expect(css).toContain(
      "margin-top: calc(var(--tpl-title-content-gap) - var(--tpl-flow-gap))",
    );
  });
});
