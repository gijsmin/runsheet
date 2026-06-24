import { motion } from "@runsheet/ui/motion/react";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { SparklesIcon, TableIcon, UsersIcon } from "lucide-react";
import { useTemplatesEditorContext } from "../../core/editor-context";
import { selectAndConfigure } from "../../lib/editor-actions";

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
  // green-700 / amber-700: darker than the -600 shades so the sample status text
  // clears WCAG AA (4.5:1) against the light table background.
  Accredited: "#15803D",
  Pending: "#B45309",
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

  const configure = () =>
    selectAndConfigure(editor, getPos(), onConfigureBlock);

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
