import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { LockIcon } from "lucide-react";
import {
  hasMoreRemarks,
  latestRemarks,
} from "@/modules/attendees/lib/attendee-detail-overview";
import { BlockHeader, SecLink, Surface } from "../attendee-detail-page-blocks";
import type { AttendeeDetailData, Remark } from "../attendee-detail-view-model";
import { EmptyState } from "./section-empty-state";

/**
 * Compact remark row for the Overview "Latest remarks" preview — lighter than the
 * full Remarks-tab card (no role line, no edit affordance, 2-line body clamp).
 */
const RemarkRow = ({ remark }: { remark: Remark }) => (
  <div className="grid grid-cols-[24px_1fr] gap-2.5 px-3.5 py-3 [&+&]:border-border-1 [&+&]:border-t">
    <SeededAvatar
      name={remark.author || "—"}
      seed={remark.seed ?? remark.id}
      className="size-6 shrink-0 text-or"
    />
    <div className="min-w-0">
      <div className="flex items-baseline gap-2">
        <span className="truncate font-medium text-foreground text-xxs">
          {remark.author}
        </span>
        <span className="shrink-0 text-or text-text-3">{remark.when}</span>
      </div>
      <p className="mt-0.5 line-clamp-2 text-foreground leading-relaxed">
        {remark.body}
      </p>
    </div>
  </div>
);

export const LatestRemarksSection = ({
  data,
  onAddRemark,
  onViewAllRemarks,
  className,
}: {
  data: AttendeeDetailData;
  onAddRemark: () => void;
  onViewAllRemarks: () => void;
  className?: string;
}) => {
  const t = useTranslation();
  const remarks = latestRemarks(data.remarks);
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.latestRemarksTitle")} />
      {data.remarks.length === 0 ? (
        <EmptyState
          label={t("attendees.remarks.countNone")}
          actionLabel={t("attendees.remarks.add")}
          onAction={onAddRemark}
        />
      ) : (
        <Surface>
          <Button
            type="button"
            variant="ghost"
            onClick={onAddRemark}
            // Button base is `border border-transparent`, so `border-border-1`
            // colours all four sides — zero the other three to keep only the
            // bottom divider (matches the DetailsSection toggle pattern).
            className="flex h-auto w-full justify-start gap-2 rounded-none border-border-1 border-x-0 border-t-0 border-b px-3.5 py-3 text-left hover:bg-hover"
          >
            <LockIcon className="size-3.5 text-text-4" aria-hidden="true" />
            <span className="text-text-4 text-xs">
              {t("attendees.detail.page.addRemarkInline")}
            </span>
          </Button>
          {remarks.map((remark) => (
            <RemarkRow key={remark.id} remark={remark} />
          ))}
          {hasMoreRemarks(data.remarks.length) ? (
            <SecLink onClick={onViewAllRemarks}>
              {t("attendees.detail.page.viewAllRemarks")}
            </SecLink>
          ) : null}
        </Surface>
      )}
    </section>
  );
};
