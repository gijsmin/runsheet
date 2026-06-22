import { useTranslation } from "@runsheet/i18n";
import { ChevronDownIcon, ExternalLinkIcon } from "lucide-react";
import { useState } from "react";

export type CheckInInfoField = { label: string; value: string };

type Props = {
  fields: CheckInInfoField[];
  overflowFields: CheckInInfoField[];
  onOpenDetail: () => void;
};

/** Compact attendee info (sticky/guestlist fields), with a Show more toggle. */
export const CheckInAttendeeInfo = ({
  fields,
  overflowFields,
  onOpenDetail,
}: Props) => {
  const t = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? [...fields, ...overflowFields] : fields;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-xxs text-text-2 uppercase tracking-wide">
          {t("events.checkIn.info.title")}
        </h3>
        <button
          type="button"
          onClick={onOpenDetail}
          className="inline-flex items-center gap-1 font-medium text-xs text-brand-soft-fg hover:underline"
        >
          {t("events.checkIn.info.openDetail")}
          <ExternalLinkIcon className="size-3" />
        </button>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
        {visible.map((field, index) => (
          // Custom-field labels can collide (or match a fixed label); pair with
          // the index for a stable, unique key.
          <div
            key={`${field.label}-${index}`}
            className="min-w-0 gap-0.5 flex flex-col"
          >
            <dt className="text-xs text-text-3 uppercase">{field.label}</dt>
            <dd className="truncate text-sm text-text-1">
              {field.value || "—"}
            </dd>
          </div>
        ))}
      </dl>
      {overflowFields.length > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="inline-flex items-center gap-1 self-start font-medium text-xs text-brand-soft-fg"
        >
          {expanded
            ? t("events.checkIn.info.showLess")
            : t("events.checkIn.info.showMore")}
          <ChevronDownIcon
            className={`size-3 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      )}
    </section>
  );
};
