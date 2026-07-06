import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { type BlockNode, eventHeaderConfigSchema } from "@runsheet/validation";
import { ImageIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  VARIABLE_PILL_CLASS,
  VARIABLE_PILL_STYLE,
} from "../../lib/editor-control-styles";

export type EventHeaderPreviewData = {
  title: string;
  date: string | null;
  location: string | null;
};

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
  previewData,
  frameless,
}: {
  attrs: Record<string, unknown>;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  previewData?: EventHeaderPreviewData | undefined;
  frameless: boolean;
}) => {
  const t = useTranslation();
  const parsed = eventHeaderConfigSchema.safeParse(attrs);
  const config = parsed.success
    ? parsed.data
    : eventHeaderConfigSchema.parse({});
  const imageUrl = config.bannerImage
    ? resolveImageUrl?.(config.bannerImage.fileId)
    : undefined;
  if (config.mode === "banner") {
    return (
      <div
        className={cn(
          "overflow-hidden bg-surface-2",
          !frameless && "rounded-md border border-border-1",
        )}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={config.bannerImage?.alt ?? ""}
            className="block aspect-[16/7] w-full"
            style={{
              objectFit: config.bannerImage?.objectFit ?? "cover",
              objectPosition: config.bannerImage?.position ?? "center",
            }}
          />
        ) : (
          <div className="flex aspect-[16/7] items-center gap-2 px-4 text-left text-text-3">
            <ImageIcon className="size-5" aria-hidden="true" />
            <span className="font-medium text-xs">
              {t("templates.editor.managed.noBanner")}
            </span>
          </div>
        )}
      </div>
    );
  }
  const title = previewData?.title || t("templates.editor.preview.eventName");
  const meta = [
    config.showLocation
      ? (previewData?.location ?? t("templates.editor.preview.venue"))
      : null,
    config.showDateRange
      ? (previewData?.date ?? t("templates.editor.preview.eventDate"))
      : null,
  ].filter((value): value is string => Boolean(value));
  return (
    <div
      className={cn(
        "flex min-h-32 items-end px-4 py-4",
        !frameless && "rounded-md border border-border-1",
      )}
      style={{
        backgroundColor: config.backgroundColor,
        color: config.textColor,
      }}
    >
      <div className="min-w-0">
        <p className="m-0 text-balance font-semibold text-xl leading-tight">
          {title}
        </p>
        {meta.length > 0 ? (
          <p className="m-0 mt-2 text-xs leading-relaxed opacity-75">
            {meta.join(" · ")}
          </p>
        ) : null}
      </div>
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
  eventHeaderPreview,
  frameless = false,
}: {
  node: BlockNode;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  eventHeaderPreview?: EventHeaderPreviewData | undefined;
  frameless?: boolean;
}): ReactNode => {
  if (node.type === "event_header")
    return (
      <EventHeaderPreview
        attrs={"attrs" in node ? node.attrs : {}}
        resolveImageUrl={resolveImageUrl}
        previewData={eventHeaderPreview}
        frameless={frameless}
      />
    );
  if (node.type === "attendee_details") return <AttendeeDetailsPreview />;
  return null;
};
