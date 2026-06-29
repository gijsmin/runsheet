import { useTranslation } from "@runsheet/i18n";
import type { BlockNode } from "@runsheet/validation";
import { BracesIcon, ImageIcon } from "lucide-react";
import type { ReactNode } from "react";

/** A variable chip used in the managed-block previews — same brand-soft token as
 *  the rich-text variable pill (a data token, not a lifecycle status colour). */
const Chip = ({ children }: { children: string }) => (
  <span className="inline-flex select-none items-center gap-1 rounded-sm border border-brand/20 bg-brand-soft px-1.5 py-0.5 font-medium text-[11px] text-brand-soft-fg">
    <BracesIcon className="size-3 shrink-0" aria-hidden="true" />
    {children}
  </span>
);

const FieldGroup = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="space-y-1">
    <p className="font-medium text-[10px] text-text-4 uppercase tracking-wide">
      {label}
    </p>
    <div className="flex flex-wrap items-center gap-1">{children}</div>
  </div>
);

const EventHeaderPreview = () => {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-3 rounded-md border border-border-1 bg-surface-2 px-3 py-2.5">
      <div className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-soft-fg">
        <ImageIcon className="size-5" aria-hidden="true" />
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <Chip>{t("templates.editor.preview.eventName")}</Chip>
        <Chip>{t("templates.editor.preview.eventDate")}</Chip>
        <Chip>{t("templates.editor.preview.venue")}</Chip>
      </div>
    </div>
  );
};

const AttendeeDetailsPreview = () => {
  const t = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-md border border-border-1 bg-surface-2 px-3 py-2.5">
      <FieldGroup label={t("templates.editor.preview.attendee")}>
        <Chip>{t("templates.editor.preview.firstName")}</Chip>
        <Chip>{t("templates.editor.preview.lastName")}</Chip>
      </FieldGroup>
      <FieldGroup label={t("templates.editor.preview.partner")}>
        <Chip>{t("templates.editor.preview.partnerName")}</Chip>
      </FieldGroup>
      <FieldGroup label={t("templates.editor.preview.assignedItems")}>
        <Chip>{t("templates.editor.preview.items")}</Chip>
      </FieldGroup>
      <FieldGroup label={t("templates.editor.preview.date")}>
        <Chip>{t("templates.editor.preview.arrivalDate")}</Chip>
      </FieldGroup>
    </div>
  );
};

/**
 * The rich preview of what a managed system block renders at page time: the
 * event-header identity block (logo + event variables) and the general-
 * information block (the attendee/partner/items/date variable table). Other
 * system kinds have no preview and fall back to the description note alone.
 */
export const SystemBlockPreview = ({
  kind,
}: {
  kind: BlockNode["type"];
}): ReactNode => {
  if (kind === "event_header") return <EventHeaderPreview />;
  if (kind === "attendee_details") return <AttendeeDetailsPreview />;
  return null;
};
