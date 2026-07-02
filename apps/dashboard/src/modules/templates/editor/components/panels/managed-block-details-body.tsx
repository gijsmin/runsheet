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
} from "@runsheet/validation";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { managedDescriptionKey } from "../cards/managed-placeholder";
import { SystemBlockPreview } from "../cards/system-block-preview";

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
  onChange,
  onMove,
}: {
  node: BlockNode;
  label: string;
  removable: boolean;
  movable?: boolean;
  readOnly: boolean;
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
          <SystemBlockPreview kind={node.type} />
        </section>
      )}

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
