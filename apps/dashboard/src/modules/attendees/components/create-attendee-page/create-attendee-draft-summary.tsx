import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";
import type { CreateAttendeeIssue } from "@/modules/attendees/lib/create-attendee-summary";

const ISSUE_MESSAGE: Record<CreateAttendeeIssue, TranslationKey> = {
  "name-required": "attendees.create.issueNameRequired",
  "email-invalid": "attendees.create.issueEmailInvalid",
  "dates-required": "attendees.create.issueDatesRequired",
  "fields-incomplete": "attendees.create.issueFieldsIncomplete",
};

/** One summary row, mirroring the detail-page SummarySection rows. */
const SummaryRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="grid grid-cols-[auto_1fr] items-center gap-2.5 px-3.5 py-2 text-xxs [&+&]:border-border-1 [&+&]:border-t">
    <span className="text-text-3">{label}</span>
    <span className="min-w-0 truncate text-right font-medium text-foreground tabular-nums">
      {value}
    </span>
  </div>
);

/**
 * Sticky draft summary: the local "Draft" state, a readiness pill, a recap of
 * the key sections, an issues card, "Create another after saving", and the
 * primary Create action. Status is purely local UI — nothing persists until
 * Create. Built on the shared BlockHeader + Surface atoms.
 */
export const CreateAttendeeDraftSummary = ({
  eventName,
  guestlistName,
  hasDates,
  datesValue,
  itemsValue,
  relatedCount,
  requiredFieldsComplete,
  issues,
  canSubmit,
  submitting,
  createAnother,
  onCreateAnotherChange,
  onSubmit,
}: {
  eventName: string;
  guestlistName: string;
  hasDates: boolean;
  /** e.g. "2 of 3" — already formatted by the page. */
  datesValue: string;
  /** e.g. "3 items · 12 units" — already formatted by the page. */
  itemsValue: string;
  relatedCount: number;
  requiredFieldsComplete: boolean;
  issues: readonly CreateAttendeeIssue[];
  canSubmit: boolean;
  submitting: boolean;
  createAnother: boolean;
  onCreateAnotherChange: (next: boolean) => void;
  onSubmit: () => void;
}) => {
  const t = useTranslation();
  const ready = issues.length === 0;

  return (
    <section className="w-full min-w-0">
      <BlockHeader
        title={t("attendees.create.draftSummaryTitle")}
        action={
          <StatusBadge
            label={
              ready
                ? t("attendees.create.readyToCreate")
                : t("attendees.create.draftLabel")
            }
            tone={ready ? "success" : "warning"}
            variant="soft"
            className="text-xxs"
          />
        }
      />
      <Surface>
        <div className="py-1">
          <SummaryRow
            label={t("attendees.create.summaryEvent")}
            value={eventName}
          />
          <SummaryRow
            label={t("attendees.create.summaryList")}
            value={guestlistName}
          />
          {hasDates ? (
            <SummaryRow
              label={t("attendees.create.summaryDates")}
              value={datesValue}
            />
          ) : null}
          <SummaryRow
            label={t("attendees.items.sectionTitle")}
            value={itemsValue}
          />
          <SummaryRow
            label={t("attendees.create.summaryRelated")}
            value={relatedCount}
          />
          <SummaryRow
            label={t("attendees.create.summaryRequiredFields")}
            value={
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  requiredFieldsComplete ? "text-status-green" : "text-text-3",
                )}
              >
                {requiredFieldsComplete ? (
                  <CheckIcon className="size-3" aria-hidden="true" />
                ) : null}
                {requiredFieldsComplete
                  ? t("attendees.create.requiredComplete")
                  : t("attendees.create.requiredIncomplete")}
              </span>
            }
          />
        </div>

        <div className="border-border-1 border-t px-3.5 py-3">
          <h3 className="mb-1.5 font-medium text-text-3 uppercase tracking-wide">
            {t("attendees.create.issuesTitle")}
          </h3>
          {ready ? (
            <p className="flex items-center gap-1.5 text-status-green text-xs">
              <CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
              {t("attendees.create.noIssues")}
            </p>
          ) : (
            <ul className="space-y-1">
              {issues.map((issue) => (
                <li
                  key={issue}
                  className="flex items-start gap-1.5 text-text-2 text-xs"
                >
                  <span
                    className="mt-1 size-1.5 shrink-0 rounded-full bg-status-yellow"
                    aria-hidden
                  />
                  {t(ISSUE_MESSAGE[issue])}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3 border-border-1 border-t p-3.5">
          <label
            htmlFor="create-another-after-saving"
            className="flex items-center gap-2 text-foreground text-xs"
          >
            <Checkbox
              id="create-another-after-saving"
              checked={createAnother}
              disabled={submitting}
              onCheckedChange={(checked) =>
                onCreateAnotherChange(checked === true)
              }
            />
            {t("attendees.create.createAnother")}
          </label>
          <Button
            type="button"
            variant="default"
            size="sm"
            className="w-full"
            disabled={!canSubmit || submitting}
            onClick={onSubmit}
          >
            {t("attendees.create.submit")}
          </Button>
        </div>
      </Surface>
    </section>
  );
};
