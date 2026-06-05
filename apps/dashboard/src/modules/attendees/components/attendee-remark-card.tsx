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
import { toast } from "sonner";
import type { AttendeeRemark } from "@/modules/attendees/lib/attendee-detail-records";
import { isValidRemarkBody } from "@/modules/attendees/lib/attendee-remark-form";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";

/**
 * One internal remark card (design `remarks-list.png` / `inline-edit.png`). Shows the
 * author avatar + name + workspace title, a right-aligned timestamp with an
 * optional "Edited" pill, and the body with a "Show more" clamp for long text.
 * Managers reveal an edit affordance on hover/focus; editing swaps in a textarea
 * with an inline Delete (confirmed) + Cancel + Save footer. Delete is a
 * server-side soft delete.
 */
export const AttendeeRemarkCard = ({
  remark,
  canManage,
  timestampLabel,
  updateRemark,
  deleteRemark,
  onChanged,
}: {
  remark: AttendeeRemark;
  canManage: boolean;
  timestampLabel: string;
  updateRemark: (remarkId: string, body: string) => Promise<unknown>;
  deleteRemark: (remarkId: string) => Promise<unknown>;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(remark.body);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const authorName = remark.createdBy
    ? formatUserName(remark.createdBy)
    : t("attendees.remarks.sectionTitle");
  const authorSeed = remark.createdBy?.id ?? remark.id;
  const wasEdited = remark.updatedAt !== remark.createdAt;

  const saveEdit = () => {
    if (!isValidRemarkBody(draft)) return;
    setBusy(true);
    void updateRemark(remark.id, draft.trim())
      .then(() => {
        toast.success(t("attendees.remarks.updateSuccess"));
        setEditing(false);
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.remarks.updateError"));
      })
      .finally(() => setBusy(false));
  };

  const runDelete = () => {
    setBusy(true);
    void deleteRemark(remark.id)
      .then(() => {
        toast.success(t("attendees.remarks.deleteSuccess"));
        setConfirmDelete(false);
        setEditing(false);
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.remarks.deleteError"));
      })
      .finally(() => setBusy(false));
  };

  if (editing) {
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
                setEditing(false);
                setDraft(remark.body);
              }}
            >
              {t("attendees.remarks.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy || !isValidRemarkBody(draft)}
              onClick={saveEdit}
            >
              {t("attendees.remarks.saveEdit")}
            </Button>
          </div>
        </div>

        <DeleteConfirmDialog
          open={confirmDelete}
          busy={busy}
          onOpenChange={setConfirmDelete}
          onConfirm={runDelete}
        />
      </div>
    );
  }

  return (
    <div className="group rounded-[10px] border border-border-1 bg-surface px-3.5 py-3 transition-colors hover:bg-surface-2">
      <div className="flex items-center gap-2.5">
        <SeededAvatar
          name={authorName}
          seed={authorSeed}
          className="size-7 shrink-0 text-or"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground text-sm leading-tight">
            {authorName}
          </p>
          {remark.createdByTitle ? (
            <p className="truncate text-text-3 text-xs leading-tight">
              {remark.createdByTitle}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {wasEdited ? (
            <span className="rounded-full bg-surface-3 px-1.5 py-0.5 text-[10.5px] text-text-3 leading-none">
              {t("attendees.remarks.edited")}
            </span>
          ) : null}
          <time dateTime={remark.createdAt} className="text-text-3 text-xs">
            {timestampLabel}
          </time>
          {canManage ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 text-text-3 opacity-0 transition-opacity focus-visible:opacity-100 hover:text-foreground group-hover:opacity-100"
              aria-label={t("attendees.remarks.editAria")}
              onClick={() => {
                setDraft(remark.body);
                setEditing(true);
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
  }, [body, expanded]);

  return (
    <div className="mt-2.5">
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
