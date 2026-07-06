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

const bannerNode = {
  ...node,
  mode: "banner",
  bannerImage: {
    url: "https://example.com/banner.jpg",
    alt: "Upclose 2026 banner",
    objectFit: "cover",
    position: "center",
  },
} as const;

describe("EventHeader", () => {
  it("keeps the post-header inset equal to the card side padding", () => {
    const element = EventHeader({ node });

    expect(isValidElement(element)).toBe(true);
    expect(String(element.props.className)).toContain("mb-0");
    expect(String(element.props.className)).toContain("md:mb-6");
    expect(String(element.props.className)).not.toContain("md:mb-0");
    expect(String(element.props.className)).not.toContain("tpl-");
  });

  it("renders banner images at their natural aspect ratio", () => {
    const element = EventHeader({ node: bannerNode });

    expect(isValidElement(element)).toBe(true);
    expect(String(element.props.className)).not.toContain("aspect-16/7");
    const image = element.props.children;
    expect(isValidElement(image)).toBe(true);
    expect(String(image.props.className)).toContain("h-auto");
    expect(String(image.props.className)).toContain("w-full");
    expect(String(image.props.className)).not.toContain("size-full");
  });
});
