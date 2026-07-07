import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import { LinkRow } from "./link";

describe("LinkRow", () => {
  it("renders map links as the designed preview panel", () => {
    const row = LinkRow({
      node: {
        type: "map_link",
        href: "https://maps.example.test/site",
        label: "SITE & TRAVEL MAP - 1280 x 720",
      },
    });

    expect(isValidElement(row)).toBe(true);
    expect(row.props.href).toBe("https://maps.example.test/site");
    expect(row.props.className).toContain("aspect-video");
    expect(row.props.className).toContain("rounded-lg");
    expect(JSON.stringify(row.props.children)).toContain(
      "SITE & TRAVEL MAP - 1280 x 720",
    );
  });

  it("keeps ordinary link blocks inline", () => {
    const row = LinkRow({
      node: {
        type: "link_block",
        href: "https://example.test",
        label: "Open guide",
      },
    });

    expect(isValidElement(row)).toBe(true);
    expect(row.props.className).toContain("inline-flex");
    expect(row.props.className).not.toContain("aspect-video");
  });
});
