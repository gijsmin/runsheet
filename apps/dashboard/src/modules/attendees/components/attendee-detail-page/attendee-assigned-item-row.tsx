import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { MoreHorizontalIcon } from "lucide-react";
import type { LifecycleTone } from "./attendee-detail-view-model";

/**
 * Shared assigned-item row atoms used by the Overview's date-grouped read view:
 * the lifecycle status badge + the inert "⋯" rest affordance. The editable
 * grouped row (with its inline expand editor) was replaced by the Items-tab
 * matrix, so only these read-only atoms remain.
 */

const STATUS_BADGE_TONE: Record<LifecycleTone, StatusBadgeTone> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
  issued: "neutral",
};

const STATUS_LABEL_KEY: Record<"pending" | "approved", TranslationKey> = {
  pending: "attendees.detail.page.itemStatusPending",
  approved: "attendees.detail.page.itemStatusApproved",
};

export const ItemStatusBadge = ({ tone }: { tone: "pending" | "approved" }) => {
  const t = useTranslation();
  return (
    <StatusBadge
      label={t(STATUS_LABEL_KEY[tone])}
      tone={STATUS_BADGE_TONE[tone]}
      dot
      className="px-2 py-0.5 text-or"
    />
  );
};

/** The inert rest-state "⋯" affordance shown when the row is read-only. */
export const RowMoreRest = () => {
  const t = useTranslation();
  return (
    <Button
      type="button"
      aria-label={t("attendees.items.more")}
      variant="ghost"
      size="icon-xs"
      className="text-text-2"
    >
      <MoreHorizontalIcon className="size-4" aria-hidden="true" />
    </Button>
  );
};
