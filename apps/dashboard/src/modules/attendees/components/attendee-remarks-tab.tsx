import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { LockIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AttendeeRemarkCard } from "@/modules/attendees/components/attendee-remark-card";
import { AttendeeTabEmptyState } from "@/modules/attendees/components/attendee-tab-empty-state";
import type { AttendeeRemark } from "@/modules/attendees/lib/attendee-detail-records";
import { isValidRemarkBody } from "@/modules/attendees/lib/attendee-remark-form";
import { formatRemarkTimestamp } from "@/modules/attendees/lib/attendee-remark-timestamp";

export type AttendeeRemarksTabProps = {
  remarks: readonly AttendeeRemark[];
  /** `attendee.remarks.manage` gates add/edit/delete; view-only otherwise. */
  canManage: boolean;
  addRemark: (body: string) => Promise<unknown>;
  updateRemark: (remarkId: string, body: string) => Promise<unknown>;
  deleteRemark: (remarkId: string) => Promise<unknown>;
  onChanged: () => void;
  /** Reference time for "Today" timestamps; injectable for stories/tests. */
  now?: Date;
};

/**
 * Remarks tab body (design `docs/designs/attendees/notes/*`). Internal-
 * only: a lock-badged header with a remark count, an add composer ("Visible to
 * your team only"), and remarks rendered newest-first as author cards. Managers
 * (`attendee.remarks.manage`) get the composer + per-remark inline edit/delete;
 * view-only viewers (`attendee.remarks.view`) see a read-only notice and the list
 * with no controls. Backend authorization stays authoritative.
 */
export const AttendeeRemarksTab = ({
  remarks,
  canManage,
  addRemark,
  updateRemark,
  deleteRemark,
  onChanged,
  now,
}: AttendeeRemarksTabProps) => {
  const t = useTranslation();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  // When the list is empty the composer is collapsed behind "Add the first
  // remark"; once remarks exist it is always open for managers.
  const [composerOpen, setComposerOpen] = useState(false);

  // Newest first; the server returns chronological, the drawer renders reversed.
  const orderedRemarks = useMemo(
    () =>
      remarks
        .slice()
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [remarks],
  );

  const hasRemarks = orderedRemarks.length > 0;
  const showComposer = canManage && (hasRemarks || composerOpen);
  const referenceNow = now ?? new Date();
  const todayLabel = t("attendees.remarks.today");

  const submit = () => {
    if (!isValidRemarkBody(draft)) return;
    setBusy(true);
    void addRemark(draft.trim())
      .then(() => {
        toast.success(t("attendees.remarks.addSuccess"));
        setDraft("");
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.remarks.addError"));
      })
      .finally(() => setBusy(false));
  };

  const cancelComposer = () => {
    setDraft("");
    if (!hasRemarks) setComposerOpen(false);
  };

  const countLabel =
    orderedRemarks.length === 0
      ? t("attendees.remarks.countNone")
      : t(
          orderedRemarks.length === 1
            ? "attendees.remarks.count"
            : "attendees.remarks.countPlural",
          { count: orderedRemarks.length },
        );

  return (
    <WorkspacePaneBody>
      <section className="px-5 pt-4">
        <div className="mb-3 flex min-h-6 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="font-semibold text-foreground text-sm">
              {t("attendees.remarks.sectionTitle")}
            </h2>
            <Badge variant="secondary" className="gap-1 text-text-3">
              <LockIcon className="size-3" aria-hidden="true" />
              {t("attendees.remarks.internalOnly")}
            </Badge>
          </div>
          <span className="shrink-0 text-text-3 text-xs">{countLabel}</span>
        </div>

        {!canManage ? (
          <p className="mb-3 flex items-center gap-1.5 rounded-[8px] border border-border-1 bg-surface-2 px-3 py-2 text-text-3 text-xs">
            <LockIcon className="size-3 shrink-0" aria-hidden="true" />
            {t("attendees.remarks.readOnlyMessage")}
          </p>
        ) : null}

        {showComposer ? (
          <div className="mb-3 overflow-hidden rounded-[10px] border border-border-1 bg-surface">
            <Textarea
              value={draft}
              disabled={busy}
              rows={3}
              placeholder={t("attendees.remarks.placeholder")}
              aria-label={t("attendees.remarks.placeholder")}
              className="min-h-[64px] resize-none border-0 bg-transparent px-3 py-2.5 text-sm shadow-none focus-visible:ring-0"
              onChange={(changeEvent) => setDraft(changeEvent.target.value)}
            />
            <div className="flex items-center justify-between gap-3 border-border-1 border-t px-3 py-2">
              <span className="flex min-w-0 items-center gap-1.5 text-text-3 text-xs">
                <LockIcon className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {t("attendees.remarks.visibleToTeam")}
                </span>
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={cancelComposer}
                >
                  {t("attendees.remarks.cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy || !isValidRemarkBody(draft)}
                  onClick={submit}
                >
                  {t("attendees.remarks.add")}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {hasRemarks ? (
          <div className="grid gap-2 pb-6">
            {orderedRemarks.map((remark) => (
              <AttendeeRemarkCard
                key={remark.id}
                remark={remark}
                canManage={canManage}
                timestampLabel={formatRemarkTimestamp(
                  remark.createdAt,
                  referenceNow,
                  todayLabel,
                )}
                updateRemark={updateRemark}
                deleteRemark={deleteRemark}
                onChanged={onChanged}
              />
            ))}
          </div>
        ) : (
          <AttendeeTabEmptyState
            icon={<LockIcon aria-hidden="true" />}
            title={t("attendees.remarks.emptyTitle")}
            description={t("attendees.remarks.emptyDescription")}
            action={
              canManage ? (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setComposerOpen(true)}
                >
                  <PlusIcon className="size-3.5" aria-hidden="true" />
                  {t("attendees.remarks.addFirst")}
                </Button>
              ) : undefined
            }
          />
        )}
      </section>
    </WorkspacePaneBody>
  );
};
