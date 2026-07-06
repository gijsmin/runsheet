import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import type { TemplateRenderModel } from "../model";
import { TemplateRenderer } from "./template-renderer";

const model: TemplateRenderModel = {
  type: "doc",
  style: {
    pageBackground: "#F4F3EF",
    contentBackground: "#FFFFFF",
    accentColor: "#5E6AD2",
    textColor: "#1C1C1D",
    mutedTextColor: "#5E5E5E",
    borderColor: "#E7E5E2",
    contentWidth: 720,
    cardRadius: 14,
  },
  content: [],
};

describe("TemplateRenderer", () => {
  it("omits the page top border so first banners sit flush", () => {
    const element = TemplateRenderer({ model });

    expect(isValidElement(element)).toBe(true);
    const main = element.props.children[0];
    expect(isValidElement(main)).toBe(true);
    const classes = String(main.props.className).split(/\s+/);
    expect(classes).toContain("border-b");
    expect(classes).toContain("md:border-x");
    expect(classes).not.toContain("border-x");
    expect(classes).not.toContain("border-y");
    expect(classes).not.toContain("border-t");
  });
});
