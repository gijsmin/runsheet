import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { eventHeaderConfigSchema, type BlockNode } from "@runsheet/validation";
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
  attrs,
  resolveImageUrl,
  eventInitials,
}: {
  attrs: Record<string, unknown>;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  eventInitials?: string | undefined;
}) => {
  const t = useTranslation();
  const parsed = eventHeaderConfigSchema.safeParse(attrs);
  const config = parsed.success
    ? parsed.data
    : eventHeaderConfigSchema.parse({});
  const imageUrl = config.bannerImage
    ? resolveImageUrl?.(config.bannerImage.fileId)
    : undefined;
  const meta = (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <Chip>{t("templates.editor.preview.eventName")}</Chip>
        <Chip>{t("templates.editor.preview.eventDate")}</Chip>
        {config.showVenue ? (
          <Chip>{t("templates.editor.preview.venue")}</Chip>
        ) : null}
      </div>
      <p className="mt-1.5 text-[11px] opacity-70">
        {t("templates.editor.preview.pageTitle")}
      </p>
    </div>
  );
  if (imageUrl) {
    return (
      <div className="space-y-2">
        <img
          src={imageUrl}
          alt={config.bannerImage?.alt ?? ""}
          className="block aspect-[3/1] w-full rounded-md"
          style={{
            objectFit: config.bannerImage?.objectFit ?? "cover",
            objectPosition: config.bannerImage?.position ?? "center",
          }}
        />
        <div style={{ color: config.textColor }}>{meta}</div>
      </div>
    );
  }
  return (
    <div
      className="-mx-3 -mb-2.5 flex items-center gap-3 px-3 py-3"
      style={{
        backgroundColor: config.backgroundColor,
        color: config.textColor,
      }}
    >
      <div
        className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md text-white"
        style={{ backgroundColor: "var(--tpl-accent)" }}
      >
        <span
          className="absolute inset-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, rgba(255,255,255,0.18) 0 4px, transparent 4px 8px)",
          }}
          aria-hidden="true"
        />
        {eventInitials ? (
          <span className="relative font-semibold text-sm tracking-wide">
            {eventInitials}
          </span>
        ) : (
          <ImageIcon className="relative size-5" aria-hidden="true" />
        )}
      </div>
      {meta}
    </div>
  );
};

const AttendeeDetailsPreview = () => {
  const t = useTranslation();
  return (
    <div className="divide-y divide-border-1 rounded-md border border-border-1 bg-surface-2 px-3">
      <Row label={t("templates.editor.preview.attendee")}>
        <Chip>{t("templates.editor.preview.fullName")}</Chip>
      </Row>
      <Row label={t("templates.editor.preview.partner")}>
        <Chip>{t("templates.editor.preview.partnerName")}</Chip>
      </Row>
      <Row label={t("templates.editor.preview.email")}>
        <Chip>{t("templates.editor.preview.email")}</Chip>
      </Row>
      <Row label={t("templates.editor.preview.customFields")}>
        <Chip>{t("templates.editor.managed.fields.allCustomFields")}</Chip>
      </Row>
    </div>
  );
};

/**
 * The rich preview of what a managed system block renders at page time: the
 * event-header identity block and the general-information block. Other
 * system kinds have no preview and fall back to the description note alone.
 */
export const SystemBlockPreview = ({
  node,
  resolveImageUrl,
  eventInitials,
}: {
  node: BlockNode;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  eventInitials?: string | undefined;
}): ReactNode => {
  if (node.type === "event_header")
    return (
      <EventHeaderPreview
        attrs={"attrs" in node ? node.attrs : {}}
        resolveImageUrl={resolveImageUrl}
        eventInitials={eventInitials}
      />
    );
  if (node.type === "attendee_details") return <AttendeeDetailsPreview />;
  return null;
};
