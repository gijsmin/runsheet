import { useTranslation } from "@runsheet/i18n";
import { LockIcon } from "lucide-react";
import { remarkCountLabel } from "@/modules/attendees/lib/attendee-remark-count";
import type { AttendeeDetailRemarksEditing } from "./attendee-detail-actions";
import { Surface } from "./attendee-detail-page-blocks";
import type { AttendeeDetailData } from "./attendee-detail-view-model";
import {
  AttendeeRemarkCard,
  type RemarkCardEditing,
} from "./attendee-remark-card";
import { AttendeeRemarkComposer } from "./attendee-remark-composer";

/** Lock pill marking the whole tab internal-only (header, next to the title). */
const InternalOnlyPill = () => {
  const t = useTranslation();
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-surface-3 px-2 py-0.5 text-text-3 text-xxs"
      title={t("attendees.remarks.internalOnlyAria")}
    >
      <LockIcon className="size-2.5" aria-hidden="true" />
      {t("attendees.remarks.internalOnly")}
    </span>
  );
};

/**
 * The Remarks tab body: an internal-only header (title + lock pill + right-aligned
 * count), the create composer (managers only), and one card per remark — or a
 * muted "No remarks" state when empty. Presentational: data is the `Remark` view
 * model, actions are injected via `remarksEditing` (absent in Storybook →
 * read-only).
 */
export const AttendeeRemarksTab = ({
  data,
  remarksEditing,
}: {
  data: AttendeeDetailData;
  remarksEditing?: AttendeeDetailRemarksEditing | undefined;
}) => {
  const t = useTranslation();
  const remarks = data.remarks;
  const count = remarks.length;
  const countLabel = remarkCountLabel(count);

  const cardEditing: RemarkCardEditing | undefined = remarksEditing?.canManage
    ? {
        canManage: true,
        busy: remarksEditing.busy,
        onUpdate: remarksEditing.onUpdate,
        onDelete: remarksEditing.onDelete,
      }
    : undefined;

  return (
    <div className="mt-6">
      <header className="flex items-center gap-2 px-0.5 pb-3">
        <h2 className="font-semibold text-foreground text-sm">
          {t("attendees.remarks.sectionTitle")}
        </h2>
        <InternalOnlyPill />
        <div className="flex-1" />
        {count > 0 ? (
          <span className="text-text-3 text-xs tabular-nums">
            {t(countLabel.key, countLabel.params)}
          </span>
        ) : null}
      </header>

      {remarksEditing?.canCreate ? (
        <AttendeeRemarkComposer
          busy={remarksEditing.busy}
          onCreate={remarksEditing.onCreate}
        />
      ) : null}

      {count === 0 ? (
        remarksEditing?.canCreate ? (
          <p className="mt-3 px-0.5 text-text-3 text-xs">
            {t("attendees.remarks.countNone")}
          </p>
        ) : (
          <Surface>
            <div className="px-3.5 py-6 text-center text-text-3 text-xs">
              {t("attendees.remarks.countNone")}
            </div>
          </Surface>
        )
      ) : (
        <div className="mt-3 flex flex-col gap-2.5">
          {remarks.map((remark) => (
            <AttendeeRemarkCard
              key={remark.id}
              remark={remark}
              editing={cardEditing}
            />
          ))}
        </div>
      )}

      {remarksEditing && !remarksEditing.canManage ? (
        <p className="mt-3 px-0.5 text-text-4 text-xs">
          {t("attendees.remarks.viewOnlyNote")}
        </p>
      ) : null}
    </div>
  );
};
