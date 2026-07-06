import { useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import { Switch } from "@runsheet/ui/components/ui/switch";
import {
  type AttendeeDetailsConfig,
  type AttendeeDetailsDensity,
  attendeeDetailsConfigSchema,
  attendeeDetailsDensityValues,
  type BlockNode,
  EVENT_HEADER_DEFAULT_BACKGROUND,
  EVENT_HEADER_DEFAULT_TEXT,
  type EventHeaderConfig,
  eventHeaderConfigSchema,
} from "@runsheet/validation";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ImageIcon,
  RotateCcwIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import type { TemplateUploadHandler } from "../../core/editor-state";
import { TEMPLATE_IMAGE_ACCEPT } from "../../lib/template-media-upload";
import { managedDescriptionKey } from "../cards/managed-placeholder";
import {
  type EventHeaderPreviewData,
  SystemBlockPreview,
} from "../cards/system-block-preview";
import { ColorSwatchRow } from "../color-swatch-row";

const EVENT_HEADER_BACKGROUND_PALETTE = [
  EVENT_HEADER_DEFAULT_BACKGROUND,
  "#FFFFFF",
  "#F4F3EF",
  "#F7F7F8",
  "#EDEBFF",
  "#4B4B7C",
  "#1F2933",
  "#000000",
] as const;

const EVENT_HEADER_TEXT_PALETTE = [
  EVENT_HEADER_DEFAULT_TEXT,
  "#FFFFFF",
  "#111827",
  "#374151",
  "#4B5563",
  "#6B7280",
  "#F9FAFB",
  "#000000",
] as const;

/**
 * The required-block inspector body: WHAT IT SHOWS (the render preview + a short
 * description), YOU CAN CHANGE (the per-block presentation options), ARRANGE
 * (move, when the block is movable), and the can't-be-removed footer note.
 * Shared by the desktop managed panel and the mobile "View details" sheet.
 */
export const ManagedBlockDetailsBody = ({
  node,
  label,
  removable,
  movable = false,
  readOnly,
  resolveImageUrl,
  eventHeaderPreview,
  uploadHandler,
  onChange,
  onMove,
}: {
  node: BlockNode;
  label: string;
  removable: boolean;
  movable?: boolean;
  readOnly: boolean;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  eventHeaderPreview?: EventHeaderPreviewData | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  onChange: (node: BlockNode) => void;
  onMove?: ((direction: "up" | "down") => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <>
      {node.type === "attendee_details" ? null : (
        <section className="space-y-2.5 px-4 py-3">
          <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
            {t("templates.editor.managed.whatItShows")}
          </p>
          <p className="text-sm text-text-2 leading-relaxed">
            {t(managedDescriptionKey(node.type))}
          </p>
          <SystemBlockPreview
            node={node}
            resolveImageUrl={resolveImageUrl}
            eventHeaderPreview={eventHeaderPreview}
          />
        </section>
      )}

      {node.type === "event_header" ? (
        <EventHeaderControls
          attrs={node.attrs}
          readOnly={readOnly}
          uploadHandler={uploadHandler}
          onChange={(attrs) => onChange({ ...node, attrs })}
        />
      ) : null}

      {node.type === "attendee_details" ? (
        <AttendeeDetailsControls
          attrs={node.attrs}
          label={label}
          readOnly={readOnly}
          onChange={(attrs) => onChange({ ...node, attrs })}
        />
      ) : null}

      {movable && onMove && !readOnly ? (
        <section className="space-y-2 px-4 py-3">
          <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
            {t("templates.editor.managed.arrange")}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onMove("up")}
            >
              <ArrowUpIcon className="size-4" data-icon="inline-start" />
              {t("templates.editor.block.moveUp")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onMove("down")}
            >
              <ArrowDownIcon className="size-4" data-icon="inline-start" />
              {t("templates.editor.block.moveDown")}
            </Button>
          </div>
        </section>
      ) : null}

      {removable ? null : (
        <div className="px-4 py-3">
          <p className="rounded-md bg-muted px-3 py-2 text-text-3 text-xs">
            {t("templates.editor.managed.requiredNote")}
          </p>
        </div>
      )}
    </>
  );
};

const ColorField = ({
  label,
  value,
  palette,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  palette: readonly string[];
  disabled: boolean;
  onChange: (value: string) => void;
}) => (
  <ColorSwatchRow
    label={label}
    value={value}
    palette={palette}
    disabled={disabled}
    onChange={onChange}
  />
);

const EventHeaderControls = ({
  attrs,
  readOnly,
  uploadHandler,
  onChange,
}: {
  attrs: Record<string, unknown>;
  readOnly: boolean;
  uploadHandler?: TemplateUploadHandler | undefined;
  onChange: (attrs: Record<string, unknown>) => void;
}) => {
  const t = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const parsed = eventHeaderConfigSchema.safeParse(attrs);
  const config = parsed.success
    ? parsed.data
    : eventHeaderConfigSchema.parse({});
  const update = (patch: Partial<EventHeaderConfig>) =>
    onChange(eventHeaderConfigSchema.parse({ ...config, ...patch }));
  const onImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !uploadHandler) return;
    setUploading(true);
    void uploadHandler(file)
      .then((uploaded) => {
        if (!uploaded) return;
        update({
          mode: "banner",
          bannerImage: {
            fileId: uploaded.id,
            alt: file.name,
            objectFit: "cover",
            position: "center",
          },
        });
      })
      .finally(() => setUploading(false));
  };

  return (
    <section className="space-y-3 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
          {t("templates.editor.managed.headerStyle")}
        </p>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={readOnly}
          onClick={() =>
            update({
              mode: "eventHeader",
              bannerImage: null,
              backgroundColor: EVENT_HEADER_DEFAULT_BACKGROUND,
              textColor: EVENT_HEADER_DEFAULT_TEXT,
              showLocation: true,
              showDateRange: true,
            })
          }
        >
          <RotateCcwIcon className="size-4" data-icon="inline-start" />
          {t("templates.editor.managed.reset")}
        </Button>
      </div>

      <SegmentedControl
        ariaLabel={t("templates.editor.managed.displayMode")}
        value={config.mode}
        onValueChange={(mode) => update({ mode })}
        className="w-full [&_button]:flex-1"
        options={[
          {
            value: "eventHeader",
            label: t("templates.editor.managed.eventHeaderMode"),
          },
          {
            value: "banner",
            label: t("templates.editor.managed.bannerMode"),
          },
        ]}
      />

      {config.mode === "banner" ? (
        <>
          <div className="space-y-1.5">
            <Label>{t("templates.editor.managed.bannerImage")}</Label>
            <div className="flex items-center gap-2 rounded-md border border-border-1 bg-surface-2 px-3 py-2">
              <div className="grid size-9 shrink-0 place-items-center rounded-md bg-background text-text-3">
                <ImageIcon className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-text-2">
                  {config.bannerImage
                    ? t("templates.editor.managed.bannerSelected")
                    : t("templates.editor.managed.noBanner")}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={readOnly || uploading || !uploadHandler}
                onClick={() => inputRef.current?.click()}
              >
                <UploadIcon className="size-4" data-icon="inline-start" />
                {uploading
                  ? t("templates.editor.media.uploading")
                  : t("templates.editor.managed.chooseImage")}
              </Button>
              {config.bannerImage ? (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t("templates.editor.managed.removeBanner")}
                  disabled={readOnly}
                  onClick={() => update({ bannerImage: null })}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              ) : null}
              <input
                ref={inputRef}
                type="file"
                accept={TEMPLATE_IMAGE_ACCEPT}
                className="hidden"
                disabled={readOnly || !uploadHandler}
                onChange={onImageFile}
              />
            </div>
          </div>

          {config.bannerImage ? (
            <div className="space-y-1.5">
              <Label htmlFor="event-header-alt">
                {t("templates.editor.media.altLabel")}
              </Label>
              <Input
                id="event-header-alt"
                value={config.bannerImage.alt ?? ""}
                disabled={readOnly}
                onChange={(event) => {
                  if (!config.bannerImage) return;
                  update({
                    bannerImage: {
                      fileId: config.bannerImage.fileId,
                      objectFit: config.bannerImage.objectFit ?? "cover",
                      position: config.bannerImage.position ?? "center",
                      alt: event.target.value || undefined,
                    },
                  });
                }}
              />
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className="grid gap-3">
            <ColorField
              label={t("templates.editor.managed.backgroundColor")}
              value={config.backgroundColor}
              palette={EVENT_HEADER_BACKGROUND_PALETTE}
              disabled={readOnly}
              onChange={(backgroundColor) => update({ backgroundColor })}
            />
            <ColorField
              label={t("templates.editor.managed.textColor")}
              value={config.textColor}
              palette={EVENT_HEADER_TEXT_PALETTE}
              disabled={readOnly}
              onChange={(textColor) => update({ textColor })}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 rounded-md border border-border-1 bg-surface-2 px-3 py-2">
              <Label
                htmlFor="event-header-show-location"
                className="min-w-0 text-sm leading-snug"
              >
                {t("templates.editor.managed.showLocation")}
              </Label>
              <Switch
                id="event-header-show-location"
                checked={config.showLocation}
                disabled={readOnly}
                onCheckedChange={(showLocation) => update({ showLocation })}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-md border border-border-1 bg-surface-2 px-3 py-2">
              <Label
                htmlFor="event-header-show-date-range"
                className="min-w-0 text-sm leading-snug"
              >
                {t("templates.editor.managed.showDateRange")}
              </Label>
              <Switch
                id="event-header-show-date-range"
                checked={config.showDateRange}
                disabled={readOnly}
                onCheckedChange={(showDateRange) => update({ showDateRange })}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
};

/** The author-editable presentation options for the general-information block. */
const AttendeeDetailsControls = ({
  attrs,
  label,
  readOnly,
  onChange,
}: {
  attrs: Record<string, unknown>;
  label: string;
  readOnly: boolean;
  onChange: (attrs: Record<string, unknown>) => void;
}) => {
  const t = useTranslation();
  const parsed = attendeeDetailsConfigSchema.safeParse(attrs);
  const config = parsed.success
    ? parsed.data
    : attendeeDetailsConfigSchema.parse({});
  const update = (patch: Partial<AttendeeDetailsConfig>) =>
    onChange({ ...config, ...patch });

  const densityOptions = attendeeDetailsDensityValues.map((value) => ({
    value,
    label:
      value === "compact"
        ? t("templates.editor.managed.densityCompact")
        : t("templates.editor.managed.densityComfortable"),
    disabled: readOnly,
  }));

  return (
    <section className="space-y-3 px-4 py-3">
      <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
        {t("templates.editor.managed.youCanChange")}
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="managed-heading">
          {t("templates.editor.managed.heading")}
        </Label>
        <Input
          id="managed-heading"
          value={config.heading ?? ""}
          placeholder={label}
          disabled={readOnly}
          onChange={(event) =>
            update({ heading: event.target.value || undefined })
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label>{t("templates.editor.managed.density")}</Label>
        <SegmentedControl
          ariaLabel={t("templates.editor.managed.density")}
          options={densityOptions}
          value={config.density}
          onValueChange={(density: AttendeeDetailsDensity) =>
            update({ density })
          }
        />
      </div>
      <div className="flex items-center justify-between gap-3 rounded-md border border-border-1 bg-surface-2 px-3 py-2">
        <Label
          htmlFor="managed-show-empty"
          className="min-w-0 text-sm leading-snug"
        >
          {t("templates.editor.managed.hideEmptyRows")}
        </Label>
        <Switch
          id="managed-show-empty"
          aria-label={t("templates.editor.managed.hideEmptyRows")}
          checked={!(config.showWhenEmpty ?? false)}
          disabled={readOnly}
          onCheckedChange={(hideEmptyRows) =>
            update({ showWhenEmpty: hideEmptyRows ? undefined : true })
          }
        />
      </div>
    </section>
  );
};
