import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { isValidRemarkBody } from "@/modules/attendees/lib/attendee-remark-form";
import type { Remark } from "./attendee-detail-view-model";

/**
 * Per-card edit/delete capability injected by the Remarks tab (absent in the
 * read-only Storybook preview). `busy` is the shared mutation flag; `onUpdate` /
 * `onDelete` resolve `true` on success so the card leaves edit mode only when the
 * change persisted (toast + refetch live in the container action hook).
 */
export type RemarkCardEditing = {
  canManage: boolean;
  busy: boolean;
  onUpdate: (remarkId: string, body: string) => Promise<boolean>;
  onDelete: (remarkId: string) => Promise<boolean>;
};

/**
 * One internal remark card: colored author avatar + name + workspace role, a
 * right-aligned timestamp with an optional "Edited" pill, and the body with a
 * 3-line "Show more" clamp. Managers reveal an edit affordance on hover/focus;
 * editing swaps in a textarea with an inline Delete (confirmed) + Cancel + Save
 * footer. Presentational — all data is the `Remark` view model, all actions are
 * injected.
 */
export const AttendeeRemarkCard = ({
  remark,
  editing,
}: {
  remark: Remark;
  editing?: RemarkCardEditing | undefined;
}) => {
  const t = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(remark.body);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const busy = editing?.busy ?? false;

  const authorName = remark.author || t("attendees.remarks.sectionTitle");

  const saveEdit = async () => {
    if (!editing || !isValidRemarkBody(draft) || busy) return;
    const ok = await editing.onUpdate(remark.id, draft.trim());
    if (ok) setIsEditing(false);
  };

  const runDelete = async () => {
    if (!editing || busy) return;
    const ok = await editing.onDelete(remark.id);
    if (ok) {
      setConfirmDelete(false);
      setIsEditing(false);
    }
  };

  if (isEditing && editing) {
    return (
      <div className="rounded-[10px] border border-primary bg-surface px-3.5 py-3 ring-1 ring-primary/20">
        <Textarea
          value={draft}
          disabled={busy}
          rows={3}
          aria-label={t("attendees.remarks.editAria")}
          className="min-h-[76px] resize-none text-sm"
          onChange={(changeEvent) => setDraft(changeEvent.target.value)}
        />
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            className="gap-1.5 px-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2Icon className="size-3.5" aria-hidden="true" />
            {t("attendees.remarks.deleteInline")}
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                setIsEditing(false);
                setDraft(remark.body);
              }}
            >
              {t("attendees.remarks.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy || !isValidRemarkBody(draft)}
              onClick={() => void saveEdit()}
            >
              {t("attendees.remarks.saveEdit")}
            </Button>
          </div>
        </div>

        <DeleteConfirmDialog
          open={confirmDelete}
          busy={busy}
          onOpenChange={setConfirmDelete}
          onConfirm={() => void runDelete()}
        />
      </div>
    );
  }

  return (
    <div className="group rounded-[10px] border border-border-1 bg-surface px-3.5 py-3 transition-colors hover:bg-surface-2">
      <div className="flex items-center gap-2.5">
        <SeededAvatar
          name={authorName}
          seed={remark.seed ?? remark.id}
          className="size-7 shrink-0 text-or"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground text-sm leading-tight">
            {authorName}
          </p>
          {remark.role ? (
            <p className="truncate text-text-3 text-xs leading-tight">
              {remark.role}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {remark.edited ? (
            <span className="rounded-full bg-surface-3 px-1.5 py-0.5 text-text-3 text-xxs leading-none">
              {t("attendees.remarks.edited")}
            </span>
          ) : null}
          <span className="text-or text-text-3">{remark.when}</span>
          {editing?.canManage ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 text-text-3 opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
              aria-label={t("attendees.remarks.editAria")}
              onClick={() => {
                setDraft(remark.body);
                setIsEditing(true);
              }}
            >
              <PencilIcon className="size-3" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>
      <RemarkBody body={remark.body} />
    </div>
  );
};

/** Remark body with a 3-line clamp and a "Show more" / "Show less" toggle. */
const RemarkBody = ({ body }: { body: string }) => {
  const t = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [clampable, setClampable] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  // Measure overflow only while clamped; once detected we keep the toggle so
  // expanding to "Show less" doesn't recompute it away.
  useLayoutEffect(() => {
    if (expanded) return;
    const el = ref.current;
    if (!el) return;
    setClampable(el.scrollHeight > el.clientHeight + 1);
  }, [expanded]);

  return (
    <div className="mt-2">
      <p
        ref={ref}
        className={cn(
          "whitespace-pre-wrap break-words text-foreground text-sm leading-relaxed",
          !expanded && "line-clamp-3",
        )}
      >
        {body}
      </p>
      {clampable ? (
        <button
          type="button"
          className="mt-1 text-primary text-xs hover:underline"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded
            ? t("attendees.remarks.showLess")
            : t("attendees.remarks.showMore")}
        </button>
      ) : null}
    </div>
  );
};

const DeleteConfirmDialog = ({
  open,
  busy,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) => {
  const t = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("attendees.remarks.deleteConfirmTitle")}</DialogTitle>
          <DialogDescription>
            {t("attendees.remarks.deleteConfirmDescription")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={busy}
            onClick={onConfirm}
          >
            {t("attendees.remarks.delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
