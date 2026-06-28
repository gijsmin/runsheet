import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { type BlockKind, CONDITIONAL_RULE_VERSION } from "@runsheet/validation";
import type { JSONContent } from "@tiptap/core";
import type { Editor } from "@tiptap/react";
import { useMemo, useRef, useState } from "react";
import type { TemplateUploadHandler } from "../core/editor-state";
import { isSingleInstanceBlockUsed } from "../lib/block-capabilities";
import type {
  BlockPresentation,
  BlockSection,
} from "../registries/template-block-registry";

const defaultNodeFor = (kind: BlockKind): JSONContent => {
  switch (kind) {
    case "heading":
      return { type: "heading", attrs: { level: 2 } };
    case "callout":
      return {
        type: "callout",
        attrs: { tone: "info" },
        content: [{ type: "paragraph" }],
      };
    case "conditional_content":
      return {
        type: "conditional_content",
        attrs: {
          version: CONDITIONAL_RULE_VERSION,
          logic: "all",
          conditions: [],
        },
        content: [{ type: "paragraph" }],
      };
    case "button":
    case "email_button":
    case "order_button":
      return { type: kind, attrs: { label: "Button", style: "primary" } };
    case "divider":
      return { type: "divider" };
    case "map_link":
      return {
        type: "map_link",
        attrs: { href: "https://maps.google.com" },
      };
    case "paragraph":
      return { type: "paragraph" };
    default:
      // Dynamic blocks: Tiptap applies the config defaults.
      return { type: kind };
  }
};

/** Insert-menu sections in display order, paired with their heading copy. */
const BLOCK_SECTIONS: { key: BlockSection; labelKey: TranslationKey }[] = [
  { key: "basic", labelKey: "templates.editor.insert.basicSection" },
  { key: "media", labelKey: "templates.editor.insert.mediaSection" },
  { key: "smart", labelKey: "templates.editor.insert.smartSection" },
];

export const InsertMenu = ({
  editor,
  blockRegistry,
  uploadHandler,
  onClose,
}: {
  editor: Editor;
  blockRegistry: BlockPresentation[];
  uploadHandler: TemplateUploadHandler;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const [search, setSearch] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingKind = useRef<"image" | "file_download">("image");

  const filtered = useMemo(
    () =>
      blockRegistry.filter((block) =>
        block.label.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [blockRegistry, search],
  );

  // Block kinds already in the document — a non-duplicatable required/hybrid block
  // (e.g. the email action button) can't be added a second time. Recomputed each
  // render (the editor instance is stable, so memoizing on it would go stale as
  // the document changes).
  const presentKinds = new Set<string>();
  editor.state.doc.descendants((node) => {
    presentKinds.add(node.type.name);
  });

  const insertBlock = (block: BlockPresentation) => {
    if (block.disabled) return;
    if (block.kind === "image" || block.kind === "file_download") {
      pendingKind.current = block.kind;
      fileInputRef.current?.click();
      return;
    }
    // Visibility rule: wrap the selected blocks when there's a selection,
    // otherwise insert an empty container ready to type or drag into. Skip the
    // wrap when the selection already spans a conditional — nesting is invalid.
    if (block.kind === "conditional_content") {
      const { from, to, empty } = editor.state.selection;
      let spansConditional = false;
      editor.state.doc.nodesBetween(from, to, (inner) => {
        if (inner.type.name === "conditional_content") spansConditional = true;
      });
      if (!empty && !spansConditional) {
        editor
          .chain()
          .focus()
          .wrapIn("conditional_content", {
            version: CONDITIONAL_RULE_VERSION,
            logic: "all",
            conditions: [],
          })
          .run();
        onClose();
        return;
      }
    }
    editor.chain().focus().insertContent(defaultNodeFor(block.kind)).run();
    onClose();
  };

  const handleFile = async (file: File) => {
    const fileId = await uploadHandler(file);
    if (fileId) {
      const attrs =
        pendingKind.current === "image"
          ? { fileId, alt: file.name }
          : { fileId, label: file.name };
      editor
        .chain()
        .focus()
        .insertContent({ type: pendingKind.current, attrs })
        .run();
    }
    onClose();
  };

  const badge = (capability: BlockPresentation["capability"]) => {
    if (capability === "dynamic_placeholder")
      return {
        text: t("templates.editor.insert.badgeRender"),
        className: "bg-status-yellow-soft text-status-yellow-fg",
      };
    if (capability === "future")
      return {
        text: t("templates.editor.insert.badgeFuture"),
        className: "bg-surface-2 text-text-3",
      };
    return {
      text: t("templates.editor.insert.badgeNow"),
      className: "bg-status-green-soft text-status-green-fg",
    };
  };

  return (
    <div className="flex max-h-[26rem] flex-col">
      <div className="border-border-1 border-b p-2">
        <Input
          size="sm"
          value={search}
          placeholder={t("templates.editor.insert.searchPlaceholder")}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="no-scrollbar overflow-y-auto overscroll-contain p-1">
        {BLOCK_SECTIONS.map(({ key: section, labelKey }) => {
          const items = filtered.filter((block) => block.section === section);
          if (items.length === 0) return null;
          return (
            <div key={section} className="mb-1">
              <p className="px-2 py-1 font-medium text-text-3 text-xxs uppercase tracking-wide">
                {t(labelKey)}
              </p>
              {items.map((block) => {
                const Icon = block.icon;
                const meta = badge(block.capability);
                const blocked = isSingleInstanceBlockUsed(
                  block.kind,
                  presentKinds,
                );
                const disabled = block.disabled || blocked;
                return (
                  <button
                    key={block.kind}
                    type="button"
                    disabled={disabled}
                    title={
                      blocked
                        ? t("templates.editor.insert.alreadyAdded")
                        : undefined
                    }
                    onClick={() => insertBlock(block)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm",
                      disabled
                        ? "cursor-not-allowed text-text-3"
                        : "text-text-1 hover:bg-overlay-item-hover",
                    )}
                  >
                    <Icon
                      className="size-4 shrink-0 text-text-2"
                      aria-hidden="true"
                    />
                    <span className="flex-1 truncate">{block.label}</span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-medium text-xxs",
                        blocked ? "bg-surface-2 text-text-3" : meta.className,
                      )}
                    >
                      {blocked
                        ? t("templates.editor.insert.alreadyAdded")
                        : meta.text}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
};
