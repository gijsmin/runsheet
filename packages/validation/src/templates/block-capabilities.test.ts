import { describe, expect, it } from "vitest";
import {
  type BlockCapabilities,
  CATEGORY_DEFAULT_CAPABILITIES,
  resolveBaseBlockCapabilities,
} from "../templates";

describe("block capabilities (base, type-independent)", () => {
  it("system blocks are not removable by default", () => {
    expect(CATEGORY_DEFAULT_CAPABILITIES.system.removable).toBe(false);
    expect(resolveBaseBlockCapabilities("attendee_details").removable).toBe(
      false,
    );
  });

  it("the event header is movable but never removable or duplicable", () => {
    // Required system cards (event header, general information) reorder like the
    // rest of the page; they just can't be removed or duplicated.
    const eventHeader = resolveBaseBlockCapabilities("event_header");
    expect(eventHeader.movable).toBe(true);
    expect(eventHeader.removable).toBe(false);
    expect(eventHeader.duplicateable).toBe(false);
    const generalInfo = resolveBaseBlockCapabilities("attendee_details");
    expect(generalInfo.movable).toBe(true);
    expect(generalInfo.removable).toBe(false);
    expect(generalInfo.duplicateable).toBe(false);
  });

  it("editable content blocks are removable, movable, and duplicateable by default", () => {
    const editable = CATEGORY_DEFAULT_CAPABILITIES.editable;
    expect(editable.removable).toBe(true);
    expect(editable.movable).toBe(true);
    expect(editable.duplicateable).toBe(true);

    const paragraph = resolveBaseBlockCapabilities("paragraph");
    expect(paragraph.removable).toBe(true);
    expect(paragraph.movable).toBe(true);
    expect(paragraph.duplicateable).toBe(true);
  });

  it("hybrid action blocks have a locked action (actionEditable false)", () => {
    expect(CATEGORY_DEFAULT_CAPABILITIES.hybrid.actionEditable).toBe(false);
    expect(resolveBaseBlockCapabilities("email_button").actionEditable).toBe(
      false,
    );
    expect(resolveBaseBlockCapabilities("order_button").actionEditable).toBe(
      false,
    );
  });

  it("hybrid action blocks are not removable by default but keep editable presentation", () => {
    const emailButton = resolveBaseBlockCapabilities("email_button");
    expect(emailButton.removable).toBe(false);
    expect(emailButton.movable).toBe(true);
    expect(emailButton.styleEditable).toBe(true);
    expect(emailButton.titleEditable).toBe(true); // the label
  });

  it("a generic body button owns its action (actionEditable true)", () => {
    expect(resolveBaseBlockCapabilities("button").actionEditable).toBe(true);
  });

  it("exposes all eight affordance flags", () => {
    const caps: BlockCapabilities = resolveBaseBlockCapabilities("paragraph");
    expect(Object.keys(caps).sort()).toEqual(
      [
        "actionEditable",
        "contentEditable",
        "duplicateable",
        "movable",
        "removable",
        "styleEditable",
        "titleEditable",
        "visibilityEditable",
      ].sort(),
    );
  });
});
