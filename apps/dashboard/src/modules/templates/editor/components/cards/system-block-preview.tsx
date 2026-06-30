import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { BlockNode } from "@runsheet/validation";
import { ImageIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  VARIABLE_PILL_CLASS,
  VARIABLE_PILL_STYLE,
} from "../../lib/editor-control-styles";

/** A variable chip used in the managed-block previews — a monospace token tinted
 *  with the live template accent so the preview mirrors the rendered page. */
const Chip = ({ children }: { children: string }) => (
  <span
    className={cn(VARIABLE_PILL_CLASS, "text-[11px]")}
    style={VARIABLE_PILL_STYLE}
  >
    {children}
  </span>
);

/** A label → pills row in the general-information table. */
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-center gap-3 py-2.5">
    <p className="w-28 shrink-0 font-medium text-[10px] text-text-4 uppercase tracking-wide">
      {label}
    </p>
    <div className="flex flex-wrap items-center gap-1">{children}</div>
  </div>
);

const EventHeaderPreview = ({
  initials,
}: {
  initials?: string | undefined;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-3 rounded-md border border-border-1 bg-surface-2 px-3 py-2.5">
      <div
        className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md text-white"
        style={{ backgroundColor: "var(--tpl-accent)" }}
      >
        {/* The diagonal hatch mirrors the v3 logo-tile texture; the event
            monogram (when known) marks it as the page's title/logo slot, else a
            generic image glyph. */}
        <span
          className="absolute inset-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, rgba(255,255,255,0.18) 0 4px, transparent 4px 8px)",
          }}
          aria-hidden="true"
        />
        {initials ? (
          <span className="relative font-semibold text-sm tracking-wide">
            {initials}
          </span>
        ) : (
          <ImageIcon className="relative size-5" aria-hidden="true" />
        )}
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
    <div className="divide-y divide-border-1 rounded-md border border-border-1 bg-surface-2 px-3">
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
  eventInitials,
}: {
  kind: BlockNode["type"];
  /** Event monogram for the header logo tile; falls back to a generic glyph. */
  eventInitials?: string | undefined;
}): ReactNode => {
  if (kind === "event_header")
    return <EventHeaderPreview initials={eventInitials} />;
  if (kind === "attendee_details") return <AttendeeDetailsPreview />;
  return null;
};
