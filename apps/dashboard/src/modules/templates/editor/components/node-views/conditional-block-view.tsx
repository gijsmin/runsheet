import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
} from "@tiptap/react";
import { ChevronDownIcon, EyeIcon, SplitIcon } from "lucide-react";
import { useTemplatesEditorContext } from "../../core/editor-context";
import { selectAndConfigure } from "../../lib/editor-actions";
import {
  type AudienceCondition,
  buildGuestlistAudienceConditions,
  summarizeVisibilityAudience,
} from "../../lib/visibility-audience";

/**
 * A tinted container that wraps ordinary blocks and governs whether they show at
 * render time. The header is authoring-only chrome. Instead of a raw rule
 * summary it shows a friendly "Shown to" audience (Everyone / guestlist names /
 * Custom visibility) with a quick picker for the event's guestlists; anything
 * more complex is edited in the existing detailed-visibility dialog. The picker
 * uses only existing persisted conditions (guestlist equals / no conditions).
 */
export const ConditionalBlockView = ({
  node,
  selected,
  editor,
  getPos,
}: NodeViewProps) => {
  const {
    resolveBlockLabel,
    audienceGuestlists,
    badges,
    readOnly,
    onConfigureBlock,
  } = useTemplatesEditorContext();

  const conditions = (
    Array.isArray(node.attrs.conditions) ? node.attrs.conditions : []
  ) as AudienceCondition[];
  const logic = node.attrs.logic === "any" ? "any" : "all";
  const nameById = new Map(
    audienceGuestlists.map((guestlist) => [guestlist.id, guestlist.name]),
  );
  const audience = summarizeVisibilityAudience(conditions, logic, nameById);
  const audienceText =
    audience.kind === "everyone"
      ? badges.shownToEveryone
      : audience.kind === "guestlists"
        ? audience.names.join(" + ")
        : badges.shownToCustom;

  const configure = () =>
    selectAndConfigure(editor, getPos(), onConfigureBlock);

  const setAudience = (next: AudienceCondition[], nextLogic: "all" | "any") => {
    const pos = getPos();
    if (typeof pos !== "number") return;
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        tr.setNodeAttribute(pos, "conditions", next);
        tr.setNodeAttribute(pos, "logic", nextLogic);
        return true;
      })
      .run();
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
        {readOnly ? (
          <span
            className="ml-auto inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium text-xxs"
            style={{
              borderColor: "var(--tpl-token-border)",
              color: "var(--tpl-muted)",
              backgroundColor: "var(--tpl-content-bg)",
            }}
          >
            <EyeIcon className="size-3" aria-hidden="true" />
            {badges.shownTo}: {audienceText}
          </span>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-border-2 bg-surface px-2 py-1 font-medium text-text-2 text-xs transition-colors hover:bg-surface-2 hover:text-foreground"
                />
              }
            >
              <EyeIcon className="size-3.5" aria-hidden="true" />
              <span>
                {badges.shownTo}: {audienceText}
              </span>
              <ChevronDownIcon className="size-3.5" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setAudience([], "all")}>
                {badges.shownToEveryone}
              </DropdownMenuItem>
              {audienceGuestlists.map((guestlist) => (
                <DropdownMenuItem
                  key={guestlist.id}
                  onClick={() =>
                    setAudience(
                      buildGuestlistAudienceConditions(guestlist.id),
                      "any",
                    )
                  }
                >
                  {guestlist.name}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={configure}>
                {badges.editDetailedVisibility}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
