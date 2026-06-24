import { describe, expect, it } from "vitest";
import {
  deriveEditorBubbleSurface,
  getEditorBubbleSurfaceIdentity,
  isEditorBubbleSuppressed,
} from "./derive-editor-bubble-surface";
import type { EditorBubbleSurfaceSnapshot } from "./types";

const snapshot = (
  overrides: Partial<EditorBubbleSurfaceSnapshot> = {},
): EditorBubbleSurfaceSnapshot => ({
  linkActive: false,
  linkHref: "",
  selectionFrom: 5,
  selectionTo: 5,
  configurableKind: null,
  configurablePos: null,
  ...overrides,
});

describe("deriveEditorBubbleSurface — hard invariant: typing shows nothing", () => {
  it("returns null for a plain paragraph/heading cursor (no target)", () => {
    expect(deriveEditorBubbleSurface(snapshot())).toBeNull();
  });

  it("returns null for a plain text selection without a link", () => {
    expect(
      deriveEditorBubbleSurface(snapshot({ selectionFrom: 5, selectionTo: 9 })),
    ).toBeNull();
  });

  it("does not surface a text-format menu for a selection (out of scope)", () => {
    // A non-empty text selection alone must not open any menu.
    expect(
      deriveEditorBubbleSurface(
        snapshot({ selectionFrom: 2, selectionTo: 14 }),
      ),
    ).toBeNull();
  });
});

describe("deriveEditorBubbleSurface — precedence", () => {
  it("derives a link when a link mark is active", () => {
    const surface = deriveEditorBubbleSurface(
      snapshot({
        linkActive: true,
        linkHref: "https://example.com",
        selectionFrom: 7,
        selectionTo: 11,
      }),
    );
    expect(surface).toEqual({
      type: "link",
      anchor: { kind: "textRange", from: 7, to: 11 },
      from: 7,
      to: 11,
      href: "https://example.com",
      isNew: false,
    });
  });

  it("derives a create-link surface on a text selection when createLink is set", () => {
    const surface = deriveEditorBubbleSurface(
      snapshot({ selectionFrom: 5, selectionTo: 9 }),
      { createLink: true },
    );
    expect(surface).toEqual({
      type: "link",
      anchor: { kind: "textRange", from: 5, to: 9 },
      from: 5,
      to: 9,
      href: "",
      isNew: true,
    });
  });

  it("lets link beat block when both are present (link inside a callout)", () => {
    const surface = deriveEditorBubbleSurface(
      snapshot({
        linkActive: true,
        linkHref: "https://x.test",
        configurableKind: "callout",
        configurablePos: 2,
      }),
    );
    expect(surface?.type).toBe("link");
  });

  it("lets variable beat the generic block surface", () => {
    const surface = deriveEditorBubbleSurface(
      snapshot({ configurableKind: "variable", configurablePos: 3 }),
    );
    expect(surface).toEqual({
      type: "variable",
      anchor: { kind: "node", pos: 3 },
      pos: 3,
    });
  });

  it("lets image beat the generic block surface", () => {
    const surface = deriveEditorBubbleSurface(
      snapshot({ configurableKind: "image", configurablePos: 8 }),
    );
    expect(surface).toEqual({
      type: "image",
      anchor: { kind: "node", pos: 8 },
      pos: 8,
    });
  });

  it("derives a block only when a configurable block snapshot is present", () => {
    expect(
      deriveEditorBubbleSurface(
        snapshot({ configurableKind: "callout", configurablePos: 2 }),
      ),
    ).toEqual({
      type: "block",
      anchor: { kind: "node", pos: 2 },
      pos: 2,
      kind: "callout",
    });
  });

  it.each([
    "button",
    "divider",
    "conditional_content",
    "attendee_table",
  ])("derives a block for configurable kind %s", (kind) => {
    const surface = deriveEditorBubbleSurface(
      snapshot({ configurableKind: kind, configurablePos: 4 }),
    );
    expect(surface).toEqual({
      type: "block",
      anchor: { kind: "node", pos: 4 },
      pos: 4,
      kind,
    });
  });
});

describe("deriveEditorBubbleSurface — suppression", () => {
  const link = snapshot({
    linkActive: true,
    linkHref: "https://x.test",
    selectionFrom: 1,
    selectionTo: 4,
  });
  const block = snapshot({ configurableKind: "callout", configurablePos: 2 });

  it("suppresses while dragging", () => {
    expect(deriveEditorBubbleSurface(link, { dragging: true })).toBeNull();
  });

  it("suppresses while a configure modal is open", () => {
    expect(
      deriveEditorBubbleSurface(block, { configureOpen: true }),
    ).toBeNull();
  });

  it("suppresses editing surfaces in read-only mode", () => {
    expect(deriveEditorBubbleSurface(link, { readOnly: true })).toBeNull();
    expect(deriveEditorBubbleSurface(block, { readOnly: true })).toBeNull();
  });
});

describe("deriveEditorBubbleSurface — dismissal", () => {
  const block5 = snapshot({ configurableKind: "callout", configurablePos: 5 });

  it("suppresses only the dismissed identity", () => {
    expect(
      deriveEditorBubbleSurface(block5, { dismissedIdentity: "block:5" }),
    ).toBeNull();
  });

  it("does not suppress a different dismissed identity", () => {
    expect(
      deriveEditorBubbleSurface(block5, { dismissedIdentity: "block:9" })?.type,
    ).toBe("block");
  });

  it("unsuppresses once the identity changes (dismiss is sticky per-identity)", () => {
    const block9 = snapshot({
      configurableKind: "callout",
      configurablePos: 9,
    });
    expect(
      deriveEditorBubbleSurface(block9, { dismissedIdentity: "block:5" }),
    ).not.toBeNull();
  });

  it("dismisses a link by its range identity, not other ranges", () => {
    const link = snapshot({
      linkActive: true,
      linkHref: "https://x.test",
      selectionFrom: 7,
      selectionTo: 11,
    });
    expect(
      deriveEditorBubbleSurface(link, { dismissedIdentity: "link:7-11" }),
    ).toBeNull();
    expect(
      deriveEditorBubbleSurface(link, { dismissedIdentity: "link:1-4" })?.type,
    ).toBe("link");
  });
});

describe("getEditorBubbleSurfaceIdentity — stable & deterministic", () => {
  it("returns an empty string for no surface", () => {
    expect(getEditorBubbleSurfaceIdentity(null)).toBe("");
  });

  it("encodes a link by its range", () => {
    expect(
      getEditorBubbleSurfaceIdentity({
        type: "link",
        anchor: { kind: "textRange", from: 3, to: 8 },
        from: 3,
        to: 8,
        href: "https://x.test",
        isNew: false,
      }),
    ).toBe("link:3-8");
  });

  it("encodes node surfaces by type and position", () => {
    expect(
      getEditorBubbleSurfaceIdentity({
        type: "variable",
        anchor: { kind: "node", pos: 12 },
        pos: 12,
      }),
    ).toBe("variable:12");
    expect(
      getEditorBubbleSurfaceIdentity({
        type: "block",
        anchor: { kind: "node", pos: 4 },
        pos: 4,
        kind: "callout",
      }),
    ).toBe("block:4");
  });

  it("is deterministic for the same surface", () => {
    const surface = deriveEditorBubbleSurface(
      snapshot({ configurableKind: "image", configurablePos: 6 }),
    );
    expect(getEditorBubbleSurfaceIdentity(surface)).toBe(
      getEditorBubbleSurfaceIdentity(surface),
    );
    expect(getEditorBubbleSurfaceIdentity(surface)).toBe("image:6");
  });
});

describe("isEditorBubbleSuppressed", () => {
  it("is false with no gating options", () => {
    expect(isEditorBubbleSuppressed({})).toBe(false);
  });

  it.each([
    ["dragging", { dragging: true }],
    ["configureOpen", { configureOpen: true }],
    ["readOnly", { readOnly: true }],
  ] as const)("is true when %s", (_label, options) => {
    expect(isEditorBubbleSuppressed(options)).toBe(true);
  });
});
