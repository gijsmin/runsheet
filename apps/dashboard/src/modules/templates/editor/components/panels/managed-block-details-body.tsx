import { useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  type AttendeeDetailsConfig,
  type AttendeeDetailsDensity,
  attendeeDetailsConfigSchema,
  attendeeDetailsDensityValues,
  type BlockNode,
} from "@runsheet/validation";
import { LockIcon } from "lucide-react";
import { managedDescriptionKey } from "../cards/managed-placeholder";

/**
 * The details body for a system/managed block — the "Managed by Runsheet"
 * explanation, the per-block editable presentation options ("You can change …"),
 * and the required-block note. Shared by the desktop managed panel and the
 * mobile "View details" sheet.
 */
export const ManagedBlockDetailsBody = ({
  node,
  label,
  removable,
  readOnly,
  onChange,
}: {
  node: BlockNode;
  label: string;
  removable: boolean;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  return (
    <>
      <div className="space-y-2 px-4 py-3">
        <p className="flex items-center gap-1.5 font-medium text-[11px] text-text-4 uppercase tracking-wide">
          <LockIcon className="size-3" aria-hidden="true" />
          {t("templates.editor.managedByRunsheet")}
        </p>
        <p className="text-sm text-text-2">
          {t(managedDescriptionKey(node.type))}
        </p>
      </div>

      {node.type === "attendee_details" ? (
        <AttendeeDetailsControls
          attrs={node.attrs}
          label={label}
          readOnly={readOnly}
          onChange={(attrs) => onChange({ ...node, attrs })}
        />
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
        <p className="text-text-3 text-xs">
          {t("templates.editor.managed.headingHelp")}
        </p>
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
    </section>
  );
};
