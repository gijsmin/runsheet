import { useTranslation } from "@runsheet/i18n";
import type { BlockNode } from "@runsheet/validation";
import { BracesIcon, ImageIcon } from "lucide-react";
import type { ReactNode } from "react";

/** A variable chip used in the managed-block previews — tinted with the live
 *  template accent so the preview mirrors the rendered page. */
const Chip = ({ children }: { children: string }) => (
  <span
    className="inline-flex select-none items-center gap-1 rounded-sm border px-1.5 py-0.5 font-medium text-[11px]"
    style={{
      backgroundColor: "var(--tpl-accent-soft)",
      color: "var(--tpl-accent)",
      borderColor: "color-mix(in srgb, var(--tpl-accent) 22%, transparent)",
    }}
  >
    <BracesIcon className="size-3 shrink-0" aria-hidden="true" />
    {children}
  </span>
);

/** A label → pills row in the general-information table. */
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline gap-3">
    <p className="w-28 shrink-0 font-medium text-[10px] text-text-4 uppercase tracking-wide">
      {label}
    </p>
    <div className="flex flex-wrap items-center gap-1">{children}</div>
  </div>
);

const EventHeaderPreview = () => {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-3 rounded-md border border-border-1 bg-surface-2 px-3 py-2.5">
      <div
        className="grid size-10 shrink-0 place-items-center rounded-md text-white"
        style={{ backgroundColor: "var(--tpl-accent)" }}
      >
        <ImageIcon className="size-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip>{t("templates.editor.preview.eventName")}</Chip>
          <Chip>{t("templates.editor.preview.eventDate")}</Chip>
          <Chip>{t("templates.editor.preview.venue")}</Chip>
        </div>
        <p className="mt-1.5 text-[11px] text-text-4">
          {t("templates.editor.preview.pageTitleLogo")}
        </p>
      </div>
    </div>
  );
};

const AttendeeDetailsPreview = () => {
  const t = useTranslation();
  return (
    <div className="space-y-2.5 rounded-md border border-border-1 bg-surface-2 px-3 py-3">
      <Row label={t("templates.editor.preview.attendee")}>
        <Chip>{t("templates.editor.preview.firstName")}</Chip>
        <Chip>{t("templates.editor.preview.lastName")}</Chip>
      </Row>
      <Row label={t("templates.editor.preview.partner")}>
        <Chip>{t("templates.editor.preview.partnerName")}</Chip>
      </Row>
      <Row label={t("templates.editor.preview.arrivalDate")}>
        <Chip>{t("templates.editor.preview.arrivalDate")}</Chip>
      </Row>
      <Row label={t("templates.editor.preview.assignedItems")}>
        <Chip>{t("templates.editor.preview.items")}</Chip>
      </Row>
    </div>
  );
};

/**
 * The rich preview of what a managed system block renders at page time: the
 * event-header identity block (logo + event variables) and the general-
 * information block (the attendee/partner/arrival/items variable table). Other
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
