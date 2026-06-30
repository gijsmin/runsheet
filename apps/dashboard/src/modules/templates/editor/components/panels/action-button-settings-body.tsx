import { useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  type BlockNode,
  type ButtonAlignment,
  type ButtonNode,
  type ButtonVariant,
  type ButtonWidth,
  buttonAlignmentValues,
  buttonVariantValues,
  buttonWidthValues,
} from "@runsheet/validation";
import { LockIcon } from "lucide-react";
import type { ReactNode } from "react";
import { resolveButtonAccent } from "../../lib/button-accent";
import { ColorSwatchRow } from "../color-swatch-row";

/** Curated accent overrides for an action button. Indigo (#4F5BC4) is the v3
 *  brand colour, offered as a selectable override only — the default stays the
 *  template accent. The live template accent is prepended to these at render. */
const ACCENT_PALETTE = [
  "#16A34A",
  "#4F5BC4",
  "#1F2933",
  "#EB5757",
  "#F59E0B",
] as const;

const Group = ({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) => (
  <section className="space-y-3 px-4 py-3">
    {label ? (
      <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
        {label}
      </p>
    ) : null}
    {children}
  </section>
);

const LockedRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-sm text-text-2">{label}</span>
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border-2 px-2 py-1 text-text-3 text-xs">
      <LockIcon className="size-3" aria-hidden="true" />
      {value}
    </span>
  </div>
);

/**
 * The editable presentation + locked action for a required action button —
 * label, alignment, width, variant, accent, the server-managed action, and the
 * "can't be removed" note. Shared by the desktop action-button panel and the
 * mobile button-settings sheet.
 */
export const ActionButtonSettingsBody = ({
  node,
  accentDefault,
  readOnly,
  onChange,
}: {
  node: ButtonNode;
  accentDefault: string;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  const setAttrs = (patch: Partial<ButtonNode["attrs"]>) =>
    onChange({ ...node, attrs: { ...node.attrs, ...patch } });

  // The effective accent — an explicit override, else the template accent —
  // matching the card preview and the email renderer.
  const effectiveAccent = resolveButtonAccent(
    node.attrs.accentColor,
    accentDefault,
  );
  // Lead the swatches with the live template accent so the default (no-override)
  // state has a ringed swatch reflecting the real colour, then the curated
  // overrides (deduped so the template accent never appears twice).
  const accentPalette = [
    accentDefault,
    ...ACCENT_PALETTE.filter(
      (color) => color.toLowerCase() !== accentDefault.toLowerCase(),
    ),
  ];

  // The required email-confirmation button offers Left / Center only (v3, both
  // desktop and mobile); right-alignment isn't part of the confirmation-CTA
  // treatment. `right` stays valid in the domain enum for other button kinds.
  const alignmentOptions = buttonAlignmentValues
    .filter((value) => value !== "right")
    .map((value) => ({
      value,
      label:
        value === "left"
          ? t("templates.editor.button.alignLeft")
          : t("templates.editor.button.alignCenter"),
    }));
  const widthOptions = buttonWidthValues.map((value) => ({
    value,
    label:
      value === "auto"
        ? t("templates.editor.button.widthAuto")
        : t("templates.editor.button.widthFull"),
  }));
  const variantOptions = buttonVariantValues.map((value) => ({
    value,
    label:
      value === "solid"
        ? t("templates.editor.button.variantSolid")
        : value === "soft"
          ? t("templates.editor.button.variantSoft")
          : t("templates.editor.button.variantOutline"),
  }));

  return (
    <>
      <Group>
        <div className="space-y-1.5">
          <Label htmlFor="button-label">
            {t("templates.editor.button.label")}
          </Label>
          <Input
            id="button-label"
            value={node.attrs.label}
            disabled={readOnly}
            onChange={(event) => setAttrs({ label: event.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t("templates.editor.button.alignment")}</Label>
          <SegmentedControl
            ariaLabel={t("templates.editor.button.alignment")}
            className="w-full"
            options={alignmentOptions}
            value={node.attrs.alignment ?? "left"}
            onValueChange={(alignment: ButtonAlignment) =>
              setAttrs({ alignment })
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t("templates.editor.button.width")}</Label>
          <SegmentedControl
            ariaLabel={t("templates.editor.button.width")}
            className="w-full"
            options={widthOptions}
            value={node.attrs.widthMode ?? "auto"}
            onValueChange={(widthMode: ButtonWidth) => setAttrs({ widthMode })}
          />
        </div>
      </Group>

      <Group>
        <div className="space-y-1.5">
          <Label>{t("templates.editor.button.variant")}</Label>
          <SegmentedControl
            ariaLabel={t("templates.editor.button.variant")}
            className="w-full"
            options={variantOptions}
            value={node.attrs.variant ?? "solid"}
            onValueChange={(variant: ButtonVariant) => setAttrs({ variant })}
          />
        </div>
        <ColorSwatchRow
          label={t("templates.editor.button.accentColor")}
          value={effectiveAccent}
          palette={accentPalette}
          disabled={readOnly}
          onChange={(accentColor) => setAttrs({ accentColor })}
        />
      </Group>

      <Group label={t("templates.editor.button.action")}>
        <LockedRow
          label={t("templates.editor.button.action")}
          value={t("templates.editor.button.actionValue")}
        />
        <LockedRow
          label={t("templates.editor.button.destination")}
          value={t("templates.editor.button.systemUrl")}
        />
        <p className="text-text-3 text-xs">
          {t("templates.editor.button.actionNote")}
        </p>
      </Group>

      <div className="px-4 py-3">
        <p className="rounded-md bg-muted px-3 py-2 text-text-3 text-xs">
          {t("templates.editor.button.requiredNote")}
        </p>
      </div>
    </>
  );
};
