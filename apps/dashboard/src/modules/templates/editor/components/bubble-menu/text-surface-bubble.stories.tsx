/**
 * Real-editor link surface parity stories. A minimal but faithful editor (the
 * real href-only Link mark + a callout) drives the actual TextSurfaceBubble
 * (desktop) and LinkEditSheet (mobile) — selection is command-driven for
 * determinism (coordinate hit-testing is flaky headless). The harness mirrors
 * template-editor's wiring: `isMobile` picks the bubble vs the bottom Sheet.
 */
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { mergeAttributes, Node } from "@tiptap/core";
import Bold from "@tiptap/extension-bold";
import Document from "@tiptap/extension-document";
import Link from "@tiptap/extension-link";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { LinkEditSheet } from "@/modules/templates/editor/components/bubble-menu/mobile/link-edit-sheet";
import { TextSurfaceBubble } from "@/modules/templates/editor/components/bubble-menu/text-surface-bubble";

// Faithful to the real editor (core/use-template-editor.ts): href-only Link.
const LinkReal = Link.extend({
  addAttributes() {
    return { href: { default: null } };
  },
}).configure({ openOnClick: false, autolink: false });

// Minimal callout (no NodeView) — enough for a nested-link anchoring check.
const CalloutMinimal = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { tone: { default: "info" } };
  },
  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-callout": "",
        class: "my-2 border-blue-400 border-l-2 pl-3",
      }),
      0,
    ];
  },
});

const SEED = `
  <p>Visit <a href="https://acme.example.com">Acme docs</a> for details.</p>
  <p>A deliberately long line of body text so that the <a href="https://wrap.example.com">link label here wraps across more than one visual line</a> for the inline middleware.</p>
  <div data-callout><p>Callout with a <a href="https://nested.example.com">nested link</a> inside.</p></div>
`;

let currentEditor: Editor | null = null;

const editorOrThrow = (): Editor => {
  if (!currentEditor) throw new Error("editor not ready");
  return currentEditor;
};

/**
 * Wait for THIS story's editor to be mounted and DOM-connected — guards against
 * a stale module-scoped handle from a sibling story under full-suite load (a
 * non-null but detached editor from a just-unmounted story).
 */
const waitForLiveEditor = async () => {
  await waitFor(() => expect(currentEditor?.view?.dom?.isConnected).toBe(true));
};

const findLinkRange = (
  editor: Editor,
  href: string,
): { from: number; to: number } => {
  let range: { from: number; to: number } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (range) return false;
    if (
      node.isText &&
      node.marks.some((m) => m.type.name === "link" && m.attrs.href === href)
    ) {
      range = { from: pos, to: pos + node.nodeSize };
    }
    return !range;
  });
  if (!range) throw new Error(`link not found: ${href}`);
  return range;
};

const selectLink = (editor: Editor, href: string): void => {
  editor.chain().focus().setTextSelection(findLinkRange(editor, href)).run();
};

const selectPlainText = (editor: Editor, substring: string): void => {
  let range: { from: number; to: number } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (range || !node.isText || !node.text) return !range;
    const index = node.text.indexOf(substring);
    if (index >= 0 && !node.marks.some((m) => m.type.name === "link")) {
      range = { from: pos + index, to: pos + index + substring.length };
    }
    return !range;
  });
  if (!range) throw new Error(`plain text not found: ${substring}`);
  editor.chain().focus().setTextSelection(range).run();
};

const LinkHarness = ({ readOnly = false }: { readOnly?: boolean }) => {
  const isMobile = useIsMobile();
  const [createOpen, setCreateOpen] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [Document, Paragraph, Text, Bold, LinkReal, CalloutMinimal],
    content: SEED,
    onCreate: ({ editor: created }) => {
      currentEditor = created;
    },
  });

  useEffect(() => {
    if (editor) currentEditor = editor;
    return () => {
      currentEditor = null;
    };
  }, [editor]);

  if (!editor) return null;

  return (
    <div className="p-8">
      <button
        type="button"
        aria-label="Create link"
        className="mb-3 rounded border px-2 py-1 text-sm"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setCreateOpen(true)}
      >
        Create link
      </button>
      <EditorContent
        editor={editor}
        className="text-sm leading-7 [&_.ProseMirror]:min-h-32 [&_.ProseMirror]:outline-none [&_a]:text-blue-600 [&_a]:underline"
      />
      {isMobile ? (
        <LinkEditSheet
          editor={editor}
          createOpen={createOpen}
          onCloseCreate={() => setCreateOpen(false)}
          disabled={readOnly}
        />
      ) : (
        <TextSurfaceBubble
          editor={editor}
          createOpen={createOpen}
          onCloseCreate={() => setCreateOpen(false)}
          disabled={readOnly}
        />
      )}
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/BubbleMenu/LinkSurface",
  component: LinkHarness,
  args: { readOnly: false },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LinkHarness>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Selecting an existing link shows the bubble with its href. */
export const ExistingLinkDesktop: Story = {
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://acme.example.com");
    await body.findByRole("toolbar", { name: "Link options" });
    await waitFor(() =>
      expect(body.getByLabelText("Link URL")).toHaveValue(
        "https://acme.example.com",
      ),
    );
  },
};

/** Focusing/typing in the URL input keeps the menu open and preserves the link
 *  range (the historical blocker for a Tiptap-BubbleMenu link editor). */
export const FocusInputKeepsMenuOpen: Story = {
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://acme.example.com");
    const input = await body.findByLabelText("Link URL");
    await userEvent.click(input);
    await userEvent.type(input, "/docs");
    expect(
      body.getByRole("toolbar", { name: "Link options" }),
    ).toBeInTheDocument();
    expect(editorOrThrow().isActive("link")).toBe(true);
  },
};

/** Editing the URL and pressing Enter updates the mark. */
export const ApplyUpdatesLink: Story = {
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://acme.example.com");
    const input = await body.findByLabelText("Link URL");
    await userEvent.clear(input);
    await userEvent.type(input, "https://updated.example.com{Enter}");
    await waitFor(() =>
      expect(editorOrThrow().getHTML()).toContain("updated.example.com"),
    );
  },
};

/** An unsafe URL shows a validation error and is not applied. */
export const UnsafeUrlRejected: Story = {
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://acme.example.com");
    const input = await body.findByLabelText("Link URL");
    await userEvent.clear(input);
    await userEvent.type(input, "javascript:alert(1)");
    await expect(await body.findByRole("alert")).toBeInTheDocument();
    await userEvent.type(input, "{Enter}");
    // The href is unchanged — the invalid value was rejected.
    expect(String(editorOrThrow().getAttributes("link").href)).toBe(
      "https://acme.example.com",
    );
  },
};

/** Remove unsets the link mark. */
export const RemoveLink: Story = {
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://acme.example.com");
    await body.findByRole("toolbar", { name: "Link options" });
    await userEvent.click(body.getByRole("button", { name: "Remove link" }));
    await waitFor(() => expect(editorOrThrow().isActive("link")).toBe(false));
  },
};

/** Create a link from a plain text selection (normalized to https). */
export const CreateLinkDesktop: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    await waitForLiveEditor();
    selectPlainText(editorOrThrow(), "details");
    expect(editorOrThrow().isActive("link")).toBe(false);
    await userEvent.click(canvas.getByRole("button", { name: "Create link" }));
    const input = await body.findByLabelText("Link URL");
    await userEvent.type(input, "example.com/new{Enter}");
    await waitFor(() => expect(editorOrThrow().isActive("link")).toBe(true));
    expect(String(editorOrThrow().getAttributes("link").href)).toBe(
      "https://example.com/new",
    );
  },
};

/** A wrapped/multi-line link still shows the bubble (inline middleware). */
export const WrappedLinkDesktop: Story = {
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://wrap.example.com");
    await body.findByRole("toolbar", { name: "Link options" });
    await waitFor(() =>
      expect(body.getByLabelText("Link URL")).toHaveValue(
        "https://wrap.example.com",
      ),
    );
  },
};

/** The open/test-link action is present and enabled for a safe link. */
export const OpenActionVisible: Story = {
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://acme.example.com");
    const openButton = await body.findByRole("button", { name: "Open link" });
    expect(openButton).toBeEnabled();
  },
};

/** Read-only does not show the editing bubble. */
export const ReadOnlyHidesMenu: Story = {
  args: { readOnly: true },
  play: async () => {
    await waitForLiveEditor();
    editorOrThrow().commands.setTextSelection(
      findLinkRange(editorOrThrow(), "https://acme.example.com"),
    );
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(
      document.body.querySelector('[aria-label="Link options"]'),
    ).toBeNull();
  },
};

/** Mobile shows the bottom Sheet, not the desktop floating bubble. */
export const MobileLinkSheet: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async () => {
    const body = within(document.body);
    await waitForLiveEditor();
    selectLink(editorOrThrow(), "https://acme.example.com");
    await expect(await body.findByLabelText("Link URL")).toBeInTheDocument();
    // The desktop floating bubble (role=toolbar) is NOT used on mobile.
    expect(
      body.queryByRole("toolbar", { name: "Link options" }),
    ).not.toBeInTheDocument();
  },
};
