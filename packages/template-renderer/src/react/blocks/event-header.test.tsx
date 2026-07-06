import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import { EventHeader } from "./event-header";

const node = {
  type: "event_header",
  mode: "eventHeader",
  title: "Upclose 2026",
  date: "16-17 May 2026",
  location: "Spaarnwoude",
  bannerImage: null,
  backgroundColor: "#F4F3EF",
  textColor: "#1F2933",
} as const;

describe("EventHeader", () => {
  it("keeps the post-header inset equal to the card side padding", () => {
    const element = EventHeader({ node, blockSpacing: "regular" });

    expect(isValidElement(element)).toBe(true);
    expect(String(element.props.className)).toContain("mb-0");
    expect(String(element.props.className)).toContain("md:mb-6");
    expect(String(element.props.className)).not.toContain("md:mb-0");
    expect(String(element.props.className)).not.toContain("tpl-");
  });
});
