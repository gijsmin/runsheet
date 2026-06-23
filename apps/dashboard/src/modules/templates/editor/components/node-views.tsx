import { cn } from "@runsheet/ui/lib/utils";
import { motion } from "@runsheet/ui/motion/react";
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
} from "@tiptap/react";
import {
  BracesIcon,
  EyeIcon,
  FileDownIcon,
  ImageIcon,
  LinkIcon,
  MapPinIcon,
  SettingsIcon,
  SparklesIcon,
  SplitIcon,
  TableIcon,
  UsersIcon,
} from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  useRef,
  useState,
} from "react";
import { useTemplatesEditorContext } from "../core/editor-context";

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

/**
 * These node views consume the `--tpl-*` CSS variables published by the editor
 * canvas root (see `getTemplateStyleVars`), so they reflect the live template
 * style configuration. The variables always cascade from the canvas; no brand
 * hex is hardcoded here. Copy arrives through the editor context.
 */

/**
 * Inline variable token. A neutral light-grey pill with a subtle border and a
 * leading `{ }` glyph so it clearly reads as a variable, while still inheriting
 * the surrounding text metrics (size / weight / line-height / colour) — the icon
 * is sized in `em` so it scales with the text. It stays compact and baseline-
 * aligned in paragraphs, headings, bold runs, and callouts and never uses the
 * template accent. Unresolved tokens read muted with a dashed border.
 */
export const VariablePillView = ({ node, selected }: NodeViewProps) => {
  const { resolveVariableLabel } = useTemplatesEditorContext();
  const scope = str(node.attrs.scope);
  const key = str(node.attrs.key);
  const label = resolveVariableLabel(scope, key);
  return (
    <NodeViewWrapper
      as="span"
      data-variable=""
      className={cn(
        "mx-0.5 inline-flex select-none items-center gap-1 rounded-sm border px-1 align-baseline",
        selected && "ring-2 ring-ring/50",
        label ? "border-solid" : "border-dashed text-[color:var(--tpl-muted)]",
      )}
      style={{
        backgroundColor: "var(--tpl-token-bg)",
        borderColor: "var(--tpl-token-border)",
      }}
      contentEditable={false}
    >
      <BracesIcon
        className="size-[0.9em] shrink-0 text-primary"
        aria-hidden="true"
      />
      {label ?? (`${scope}.${key}` || "Unknown variable")}
    </NodeViewWrapper>
  );
};

const CALLOUT_TONE: Record<string, string> = {
  info: "border-status-blue/40 bg-status-blue-soft",
  success: "border-status-green/40 bg-status-green-soft",
  warning: "border-status-yellow/40 bg-status-yellow-soft",
  danger: "border-status-red/40 bg-status-red-soft",
};

/** Callout block: tone-styled container with editable children. */
export const CalloutBlockView = ({ node }: NodeViewProps) => {
  const tone = str(node.attrs.tone) || "info";
  return (
    <NodeViewWrapper
      className={cn(
        "my-2 rounded-lg border px-3 py-2 text-sm",
        CALLOUT_TONE[tone] ?? CALLOUT_TONE.info,
      )}
    >
      <NodeViewContent />
    </NodeViewWrapper>
  );
};

/** Static button block (generic / email / order variants share this view). */
export const ButtonBlockView = ({ node, selected }: NodeViewProps) => {
  const label = str(node.attrs.label) || "Button";
  return (
    <NodeViewWrapper
      className={cn("my-2 flex", selected && "rounded ring-2 ring-ring/50")}
      contentEditable={false}
    >
      <span
        className="inline-flex select-none items-center rounded-md px-3 py-1.5 font-medium text-sm"
        style={{
          backgroundColor: "var(--tpl-accent)",
          color: "var(--tpl-content-bg)",
        }}
      >
        {label}
      </span>
    </NodeViewWrapper>
  );
};

/**
 * Divider block. The rule itself is 1px tall, so the node-view wraps it in a
 * taller padded band that forms a reliable click/selection hit area; the selected
 * state fills that band (neutral grey + ring) rather than a hairline ring so it
 * reads clearly. Clicking the band — or the block drag handle — selects the node.
 */
export const DividerBlockView = ({
  editor,
  getPos,
  selected,
}: NodeViewProps) => {
  // The 1px rule and its empty padding don't map back to the node under
  // ProseMirror's coordinate hit-testing (a click in the padding resolves to an
  // adjacent text position), so select the node explicitly when the band is
  // clicked — the padded band then becomes a real, reliable hit area.
  const select = () => {
    const pos = getPos();
    if (typeof pos === "number") {
      editor.chain().focus().setNodeSelection(pos).run();
    }
  };
  return (
    <NodeViewWrapper
      className={cn(
        "my-2 cursor-pointer rounded py-2",
        selected && "ring-2 ring-ring/50",
      )}
      style={selected ? { backgroundColor: "var(--tpl-token-bg)" } : undefined}
      contentEditable={false}
      onClick={select}
    >
      <hr className="border-t" style={{ borderColor: "var(--tpl-border)" }} />
    </NodeViewWrapper>
  );
};

type MediaConfig = {
  icon: typeof ImageIcon;
  placeholderKey:
    | "imagePlaceholder"
    | "fileDownloadPlaceholder"
    | "mapLinkPlaceholder";
};

const mediaBlockView = ({ icon: Icon, placeholderKey }: MediaConfig) =>
  function MediaBlockView({ node, selected }: NodeViewProps) {
    const { badges } = useTemplatesEditorContext();
    const detail =
      str(node.attrs.alt) || str(node.attrs.label) || str(node.attrs.fileId);
    return (
      <NodeViewWrapper
        className={cn(
          "my-2 flex items-center gap-2 rounded-lg border border-dashed bg-surface px-3 py-2 text-sm",
          selected && "ring-2 ring-ring/50",
        )}
        style={{ borderColor: "var(--tpl-border)" }}
        contentEditable={false}
      >
        <Icon
          className="size-4 shrink-0"
          style={{ color: "var(--tpl-muted)" }}
          aria-hidden="true"
        />
        <span className="font-medium">{badges[placeholderKey]}</span>
        {detail ? (
          <span
            className="truncate text-xs"
            style={{ color: "var(--tpl-muted)" }}
          >
            {detail}
          </span>
        ) : null}
      </NodeViewWrapper>
    );
  };

/**
 * Image block. Renders the actual image once the editor context resolves the
 * `fileId` to a short-lived signed URL (authoring preview only — the document
 * still stores `fileId` alone, never a URL). Falls back to a placeholder while
 * loading / unresolved. `widthMode` "full" bleeds to the card width; "normal"
 * uses an explicit `width` (drag the right-edge handle to resize) or a sensible
 * default, aligned per `alignment`.
 */
export const ImageBlockView = ({
  node,
  selected,
  updateAttributes,
}: NodeViewProps) => {
  const { resolveImageUrl, badges } = useTemplatesEditorContext();
  const fileId = str(node.attrs.fileId);
  const alt = str(node.attrs.alt);
  const full = str(node.attrs.widthMode) === "full";
  const alignment = str(node.attrs.alignment);
  const storedWidth =
    typeof node.attrs.width === "number" ? node.attrs.width : null;
  const url = fileId ? resolveImageUrl(fileId) : undefined;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const width = dragWidth ?? storedWidth;

  const justify =
    alignment === "left"
      ? "justify-start"
      : alignment === "right"
        ? "justify-end"
        : "justify-center";

  // Drag the right-edge handle to resize: track the width locally for live
  // feedback, then commit it (and pin `widthMode` to "normal") on pointer up.
  const startResize = (event: ReactPointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth =
      wrapRef.current?.getBoundingClientRect().width ?? storedWidth ?? 320;
    const maxWidth = wrapRef.current?.parentElement?.clientWidth ?? 720;
    const clampWidth = (raw: number) =>
      Math.max(40, Math.min(Math.round(raw), maxWidth));
    const onMove = (move: PointerEvent) =>
      setDragWidth(clampWidth(startWidth + (move.clientX - startX)));
    const onUp = (up: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDragWidth(null);
      updateAttributes({
        width: clampWidth(startWidth + (up.clientX - startX)),
        widthMode: "normal",
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  if (!url) {
    return (
      <NodeViewWrapper
        className={cn("my-2 flex", justify)}
        contentEditable={false}
      >
        <span
          className={cn(
            "flex items-center gap-2 rounded-lg border border-dashed bg-surface px-3 py-2 text-sm",
            full && "w-full",
            selected && "ring-2 ring-ring/50",
          )}
          style={{ borderColor: "var(--tpl-border)" }}
        >
          <ImageIcon
            className="size-4 shrink-0"
            style={{ color: "var(--tpl-muted)" }}
            aria-hidden="true"
          />
          <span className="font-medium">{badges.imagePlaceholder}</span>
          {alt ? (
            <span
              className="truncate text-xs"
              style={{ color: "var(--tpl-muted)" }}
            >
              {alt}
            </span>
          ) : null}
        </span>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper
      className={cn("my-2 flex", justify)}
      contentEditable={false}
    >
      <div
        ref={wrapRef}
        className={cn(
          "relative max-w-full",
          full ? "w-full" : !width && "max-w-sm",
        )}
        style={!full && width ? { width: `${width}px` } : undefined}
      >
        <img
          src={url}
          alt={alt}
          className={cn(
            "block h-auto w-full max-w-full rounded-md",
            selected && "ring-2 ring-ring/50",
          )}
        />
        {selected && !full ? (
          <span
            role="presentation"
            aria-hidden="true"
            onPointerDown={startResize}
            className="-translate-y-1/2 absolute top-1/2 right-0 h-10 w-1.5 translate-x-1/2 cursor-ew-resize rounded-full border border-white bg-ring/80"
          />
        ) : null}
      </div>
    </NodeViewWrapper>
  );
};
export const FileDownloadBlockView = mediaBlockView({
  icon: FileDownIcon,
  placeholderKey: "fileDownloadPlaceholder",
});
export const MapLinkBlockView = mediaBlockView({
  icon: MapPinIcon,
  placeholderKey: "mapLinkPlaceholder",
});

/**
 * Standalone link block: an authoring chip showing the link label (or href) as
 * accent-coloured link text in an outlined pill — distinct from the filled,
 * preset-destination button. The freeform counterpart to the button.
 */
export const LinkBlockView = ({ node, selected }: NodeViewProps) => {
  const label = str(node.attrs.label) || str(node.attrs.href) || "Link";
  return (
    <NodeViewWrapper
      className={cn("my-2 flex", selected && "rounded ring-2 ring-ring/50")}
      contentEditable={false}
    >
      <span
        className="inline-flex select-none items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium text-sm underline"
        style={{ borderColor: "var(--tpl-border)", color: "var(--tpl-accent)" }}
      >
        <LinkIcon className="size-4" aria-hidden="true" />
        {label}
      </span>
    </NodeViewWrapper>
  );
};

// --- Dynamic placeholder block -------------------------------------------

const SAMPLE_ROWS = [
  {
    name: "Lena Hart",
    email: "lena@crew.example",
    company: "Riverside",
    status: "Accredited",
  },
  {
    name: "Theo Adler",
    email: "theo@crew.example",
    company: "North Gate",
    status: "Pending",
  },
] as const;
type SampleRow = (typeof SAMPLE_ROWS)[number];

const STATUS_COLOR: Record<string, string> = {
  Accredited: "#16A34A",
  Pending: "#D97706",
};

const cellValue = (column: string, row: SampleRow): string => {
  if (column === "name") return row.name;
  if (column === "email") return row.email;
  if (column === "company") return row.company;
  if (column === "status") return row.status;
  return "—";
};

/** Static, editor-only sample table for the attendee-table block. */
const AttendeeSampleTable = ({ columns }: { columns: string[] }) => {
  const { badges, resolveColumnLabel, formatRowsCount, formatMoreRows } =
    useTemplatesEditorContext();
  const cols = columns.length > 0 ? columns : ["name", "email", "status"];
  return (
    <div className="p-3">
      <div
        className="overflow-hidden rounded-lg border"
        style={{ borderColor: "var(--tpl-border)" }}
      >
        <div
          className="flex items-center justify-between gap-2 border-b px-3 py-1.5"
          style={{ borderColor: "var(--tpl-border)" }}
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-status-yellow-soft px-1.5 py-0.5 font-medium text-status-yellow-fg text-xxs">
              <SparklesIcon className="size-3" aria-hidden="true" />
              {badges.sampleData}
            </span>
            <span
              className="font-medium text-xxs uppercase tracking-wide"
              style={{ color: "var(--tpl-muted)" }}
            >
              {badges.previewOnly}
            </span>
          </div>
          <span className="text-xxs" style={{ color: "var(--tpl-muted)" }}>
            {formatRowsCount(2, 96)}
          </span>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr>
              {cols.map((column) => (
                <th
                  key={column}
                  className="px-3 py-1.5 text-left font-medium uppercase tracking-wide"
                  style={{ color: "var(--tpl-muted)" }}
                >
                  {resolveColumnLabel(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SAMPLE_ROWS.map((row) => (
              <tr
                key={row.email}
                className="border-t"
                style={{ borderColor: "var(--tpl-border)" }}
              >
                {cols.map((column) => (
                  <td
                    key={column}
                    className="px-3 py-1.5"
                    style={{
                      color:
                        column === "status"
                          ? (STATUS_COLOR[row.status] ?? "var(--tpl-text)")
                          : "var(--tpl-text)",
                    }}
                  >
                    {cellValue(column, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div
          className="border-t px-3 py-1.5 text-xxs"
          style={{
            borderColor: "var(--tpl-border)",
            color: "var(--tpl-muted)",
          }}
        >
          {formatMoreRows(94)}
        </div>
      </div>
    </div>
  );
};

/**
 * Dynamic placeholder block — never fetches or resolves data. Renders a block
 * header (icon + label + source/render-time badges + a Configure shortcut) and,
 * for the attendee table, a static sample preview. Move/duplicate/delete live in
 * the contextual block popover (desktop) / docked bar (mobile), not inline here.
 */
export const DynamicBlockView = ({
  node,
  selected,
  editor,
  getPos,
}: NodeViewProps) => {
  const { resolveBlockLabel, badges, readOnly, onConfigureBlock } =
    useTemplatesEditorContext();
  const kind = node.type.name;
  const label = resolveBlockLabel(kind);
  const isAttendeeTable = kind === "attendee_table";
  const Icon = isAttendeeTable ? TableIcon : SparklesIcon;
  const columns = Array.isArray(node.attrs.columns)
    ? node.attrs.columns.filter((c): c is string => typeof c === "string")
    : [];

  const configure = () => {
    const pos = getPos();
    if (typeof pos === "number")
      editor.chain().focus().setNodeSelection(pos).run();
    onConfigureBlock();
  };

  return (
    <NodeViewWrapper
      className="my-3 overflow-hidden rounded-xl border"
      style={{
        borderColor: selected ? "var(--tpl-accent)" : "var(--tpl-border)",
        backgroundColor: "var(--tpl-content-bg)",
        boxShadow: selected ? "0 0 0 1px var(--tpl-accent)" : undefined,
      }}
      contentEditable={false}
    >
      <div
        className="flex items-start gap-2.5 border-b p-3"
        style={{ borderColor: "var(--tpl-border)" }}
      >
        <motion.span
          className="grid size-7 shrink-0 place-items-center rounded-md"
          style={{
            backgroundColor: "var(--tpl-accent-soft)",
            color: "var(--tpl-accent)",
          }}
          animate={selected ? { scale: [1, 1.18, 1] } : { scale: 1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </motion.span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="font-semibold text-sm"
              style={{ color: "var(--tpl-text)" }}
            >
              {label}
            </span>
            {isAttendeeTable ? (
              <span
                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium text-xxs"
                style={{
                  borderColor: "var(--tpl-border)",
                  color: "var(--tpl-muted)",
                }}
              >
                <UsersIcon className="size-3" aria-hidden="true" />
                {badges.guestlistSource}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 rounded border border-status-yellow/30 bg-status-yellow-soft px-1.5 py-0.5 font-medium text-status-yellow-fg text-xxs">
              <SparklesIcon className="size-3" aria-hidden="true" />
              {badges.resolvesAtRenderTime}
            </span>
          </div>
          <p className="mt-1 text-xs" style={{ color: "var(--tpl-muted)" }}>
            {isAttendeeTable
              ? badges.attendeeTableSummary
              : badges.placeholderOnly}
          </p>
        </div>
        {readOnly ? null : (
          <button
            type="button"
            onClick={configure}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-2 px-2 py-1 font-medium text-text-2 text-xs transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <SparklesIcon className="size-3.5" aria-hidden="true" />
            {badges.configure}
          </button>
        )}
      </div>
      {isAttendeeTable ? <AttendeeSampleTable columns={columns} /> : null}
    </NodeViewWrapper>
  );
};

// --- Conditional ("visibility rule") container ---------------------------

/**
 * A tinted container that wraps ordinary blocks and governs whether they show at
 * render time. The header (label + a summary of when it shows + Configure) is
 * authoring-only chrome — the final render shows/hides the children, never the
 * wrapper. The body is fully editable; blocks can be typed, inserted, or dragged
 * in/out. Configuring the actual rules opens the condition builder.
 */
export const ConditionalBlockView = ({
  node,
  selected,
  editor,
  getPos,
}: NodeViewProps) => {
  const {
    resolveBlockLabel,
    resolveConditionSummary,
    badges,
    readOnly,
    onConfigureBlock,
  } = useTemplatesEditorContext();
  const conditions = Array.isArray(node.attrs.conditions)
    ? node.attrs.conditions
    : [];
  const summary = resolveConditionSummary(conditions, node.attrs.logic);

  const configure = () => {
    const pos = getPos();
    if (typeof pos === "number")
      editor.chain().focus().setNodeSelection(pos).run();
    onConfigureBlock();
  };

  return (
    <NodeViewWrapper
      className={cn(
        "my-3 overflow-hidden rounded-xl border border-dashed",
        selected && "ring-2 ring-ring/40",
      )}
      style={{
        borderColor: "var(--tpl-token-border)",
        backgroundColor: "var(--tpl-token-bg)",
      }}
    >
      <div
        className="flex flex-wrap items-center gap-2 border-b border-dashed py-2 pr-3 pl-7"
        style={{ borderColor: "var(--tpl-token-border)" }}
        contentEditable={false}
      >
        <span
          className="grid size-6 shrink-0 place-items-center rounded-md"
          style={{
            backgroundColor: "var(--tpl-content-bg)",
            color: "var(--tpl-muted)",
          }}
          aria-hidden="true"
        >
          <SplitIcon className="size-3.5" />
        </span>
        <span
          className="font-semibold text-sm"
          style={{ color: "var(--tpl-text)" }}
        >
          {resolveBlockLabel("conditional_content")}
        </span>
        <span
          className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium text-xxs"
          style={{
            borderColor: "var(--tpl-token-border)",
            color: "var(--tpl-muted)",
            backgroundColor: "var(--tpl-content-bg)",
          }}
        >
          <EyeIcon className="size-3" aria-hidden="true" />
          {summary}
        </span>
        {readOnly ? null : (
          <button
            type="button"
            onClick={configure}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-border-2 bg-surface px-2 py-1 font-medium text-text-2 text-xs transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <SettingsIcon className="size-3.5" aria-hidden="true" />
            {badges.configure}
          </button>
        )}
      </div>
      {/* Wide left gutter: nested-block drag handles anchor flush against this
          content, so the grip sits inside the rule's gutter (reachable) instead
          of straddling the border. */}
      <div className="py-1.5 pr-3 pl-7">
        <NodeViewContent />
      </div>
    </NodeViewWrapper>
  );
};
