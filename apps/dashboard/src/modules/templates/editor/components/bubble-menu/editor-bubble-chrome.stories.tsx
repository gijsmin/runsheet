/**
 * Phase 2 foundation stories — FAKE anchors only (a placeholder element or a
 * virtual rect). No editor is mounted, because no consumers are migrated yet;
 * real-editor stories arrive with each consumer migration (Phase 3+). These
 * exercise the shared `EditorBubbleChrome` + the `useFloatingNodeBubble`
 * positioning hook across content shapes, anchor kinds, and viewports.
 */
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { expect, within } from "storybook/test";
import type { FloatingReference } from "@/modules/templates/editor/components/bubble-menu/anchors";
import { EditorBubbleChrome } from "@/modules/templates/editor/components/bubble-menu/editor-bubble-chrome";
import type { EditorBubblePlacement } from "@/modules/templates/editor/components/bubble-menu/types";
import { useFloatingNodeBubble } from "@/modules/templates/editor/components/bubble-menu/use-floating-node-bubble";

type AnchorKind = "element" | "virtual";

type HarnessArgs = {
  ariaLabel: string;
  placement: EditorBubblePlacement;
  anchorKind: AnchorKind;
  content: ReactNode;
};

const AnchoredChrome = ({
  ariaLabel,
  placement,
  anchorKind,
  content,
}: HarnessArgs) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const virtual = useMemo<FloatingReference>(
    () => ({ getBoundingClientRect: () => new DOMRect(240, 180, 240, 28) }),
    [],
  );
  const reference = anchorKind === "virtual" ? virtual : anchorEl;
  const { setFloating, floatingStyles } = useFloatingNodeBubble({
    open: true,
    reference,
    placement,
  });

  return (
    <div className="relative flex min-h-[440px] items-center justify-center p-16">
      {anchorKind === "element" ? (
        <div
          ref={setAnchorEl}
          className="rounded-lg border border-border-2 bg-surface-2 px-6 py-10 text-sm text-text-3"
        >
          Selected block (fake anchor)
        </div>
      ) : (
        <p className="max-w-xs text-center text-text-3 text-xs">
          Virtual range anchor — a rect with no backing element (stands in for a
          text selection). The chrome positions against it.
        </p>
      )}
      <EditorBubbleChrome
        ref={setFloating}
        style={floatingStyles}
        className="z-50"
        ariaLabel={ariaLabel}
      >
        {content}
      </EditorBubbleChrome>
    </div>
  );
};

const ToolbarContent = (
  <div className="flex items-center gap-1 p-1.5">
    <Button type="button" size="icon-sm" variant="ghost" aria-label="Open link">
      <ExternalLinkIcon className="size-4" />
    </Button>
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label="Remove link"
    >
      <Trash2Icon className="size-4" />
    </Button>
  </div>
);

const FormContent = (
  <div className="flex items-center gap-1 p-1.5">
    <Input
      size="sm"
      className="h-7 w-56"
      aria-label="Link URL"
      placeholder="https://…"
    />
    <Button type="button" size="sm" variant="ghost">
      Apply
    </Button>
  </div>
);

const DestructiveContent = (
  <div className="flex items-center gap-1 p-1.5">
    <Button type="button" size="sm" variant="ghost">
      Duplicate
    </Button>
    <Button
      type="button"
      size="sm"
      variant="destructive"
      aria-label="Delete block"
    >
      <Trash2Icon className="size-4" data-icon="inline-start" />
      Delete
    </Button>
  </div>
);

const LONG_ROWS = Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`);
const LongContent = (
  <div className="max-h-[inherit] w-56 overflow-y-auto overscroll-contain p-1.5">
    {LONG_ROWS.map((row) => (
      <div key={row} className="px-3 py-1.5 text-sm text-text-2">
        {row}
      </div>
    ))}
  </div>
);

const meta = {
  title: "Dashboard/Templates/BubbleMenu/EditorBubbleChrome",
  component: AnchoredChrome,
  args: {
    ariaLabel: "Block options",
    placement: "top-start",
    anchorKind: "element",
    content: <div className="px-3 py-2 text-sm text-text-1">Bubble chrome</div>,
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AnchoredChrome>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The bare shared chrome (overlay tokens), anchored to a placeholder element. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toolbar = await canvas.findByRole("toolbar", {
      name: "Block options",
    });
    await expect(toolbar).toBeInTheDocument();
    await expect(canvas.getByText("Bubble chrome")).toBeInTheDocument();
  },
};

/** Toolbar-like content: ghost icon buttons (matches the link/block bubbles). */
export const ToolbarLikeContent: Story = {
  args: { ariaLabel: "Link options", content: ToolbarContent },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("toolbar", { name: "Link options" }),
    ).toBeInTheDocument();
    await expect(canvas.getByLabelText("Open link")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Remove link")).toBeInTheDocument();
  },
};

/** Form-like content: an inline input plus an apply action. */
export const FormLikeContent: Story = {
  args: {
    ariaLabel: "Link options",
    placement: "bottom-start",
    content: FormContent,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByLabelText("Link URL")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Apply" }),
    ).toBeInTheDocument();
  },
};

/** A destructive action sits alongside a neutral one. */
export const DestructiveAction: Story = {
  args: { content: DestructiveContent },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("button", { name: "Delete block" }),
    ).toBeInTheDocument();
  },
};

/** Fake HTMLElement anchor (explicit) — the typical node-surface case. */
export const ElementAnchor: Story = {
  args: { anchorKind: "element", content: ToolbarContent },
};

/** Fake virtual/range anchor — stands in for a text selection (link surface). */
export const VirtualAnchor: Story = {
  args: {
    anchorKind: "virtual",
    ariaLabel: "Link options",
    placement: "bottom-start",
    content: FormContent,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("toolbar", { name: "Link options" }),
    ).toBeInTheDocument();
  },
};

/** Viewport-constrained long content — the `size()` middleware caps height and
 *  the body scrolls (verified visually, not by pixel assertions). */
export const ViewportConstrainedLongContent: Story = {
  args: { content: LongContent },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Row 1")).toBeInTheDocument();
    await expect(canvas.getByText("Row 30")).toBeInTheDocument();
  },
};

/** Compact rendering at a mobile width (still a fake anchor; the real mobile
 *  Sheet/bar fallback arrives in later phases). */
export const MobileWidth: Story = {
  args: { content: ToolbarContent, ariaLabel: "Link options" },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("toolbar", { name: "Link options" }),
    ).toBeInTheDocument();
  },
};
