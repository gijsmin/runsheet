import { useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import { cn } from "@runsheet/ui/lib/utils";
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
import {
  buttonVariantStyle,
  resolveButtonAccent,
} from "../../lib/button-accent";
import { ColorSwatchRow } from "../color-swatch-row";

/** Curated accent overrides for an action button (v3 swatch set: green, indigo,
 *  near-black, violet). Indigo (#4F5BC4) is the brand colour; all are selectable
 *  overrides only — the default stays the template accent, which is prepended to
 *  these at render. */
const ACCENT_PALETTE = ["#16A34A", "#4F5BC4", "#1F2933", "#7C3AED"] as const;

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

/** The variant chooser as selectable button-preview tiles (Solid / Outline) —
 *  each tile renders the label in that variant's actual treatment, so the choice
 *  is shown, not just named (v3). Soft is deprecated (rendered as Solid). */
const VariantField = ({
  value,
  accent,
  disabled,
  options,
  label,
  onChange,
}: {
  value: ButtonVariant;
  accent: string;
  disabled: boolean;
  options: readonly { value: ButtonVariant; label: string }[];
  label: string;
  onChange: (variant: ButtonVariant) => void;
}) => (
  <div className="space-y-1.5">
    <Label>{label}</Label>
    <div
      role="radiogroup"
      aria-label={label}
      className="grid grid-cols-3 gap-2"
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.label}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-11 items-center justify-center rounded-md border bg-surface transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              active
                ? "border-primary ring-1 ring-primary"
                : "border-border-2 hover:border-border-1",
            )}
          >
            <span
              className="rounded px-2.5 py-1 font-medium text-[11px]"
              style={buttonVariantStyle(option.value, accent)}
            >
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  </div>
);

/**
 * The editable presentation + locked action for a required action button —
 * label, alignment, width, variant, accent, and the server-managed action.
 * Shared by the desktop action-button panel and the mobile button-settings
 * sheet. The `compact` (mobile) layout drops the variant chooser and folds the
 * locked action + destination into a single row, matching the v3 mobile sheet.
 */
export const ActionButtonSettingsBody = ({
  node,
  accentDefault,
  readOnly,
  compact = false,
  onChange,
}: {
  node: ButtonNode;
  accentDefault: string;
  readOnly: boolean;
  /** Mobile-sheet layout: hide the variant chooser, combine the action rows. */
  compact?: boolean;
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
      disabled: readOnly,
    }));
  const widthOptions = buttonWidthValues.map((value) => ({
    value,
    label:
      value === "auto"
        ? t("templates.editor.button.widthAuto")
        : t("templates.editor.button.widthFull"),
    disabled: readOnly,
  }));
  // Soft is deprecated for the email confirmation button — offer Solid / Outline
  // only. Legacy `soft` still validates and renders as Solid (below + renderer).
  const variantOptions = buttonVariantValues
    .filter((value) => value !== "soft")
    .map((value) => ({
      value,
      label:
        value === "solid"
          ? t("templates.editor.button.variantSolid")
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
            options={widthOptions}
            value={node.attrs.widthMode ?? "auto"}
            onValueChange={(widthMode: ButtonWidth) => setAttrs({ widthMode })}
          />
        </div>
      </Group>

      <Group>
        {compact ? null : (
          <VariantField
            label={t("templates.editor.button.variant")}
            value={
              node.attrs.variant === "soft"
                ? "solid"
                : (node.attrs.variant ?? "solid")
            }
            accent={effectiveAccent}
            disabled={readOnly}
            options={variantOptions}
            onChange={(variant) => setAttrs({ variant })}
          />
        )}
        <ColorSwatchRow
          label={t("templates.editor.button.accentColor")}
          value={effectiveAccent}
          palette={accentPalette}
          disabled={readOnly}
          onChange={(accentColor) => setAttrs({ accentColor })}
        />
      </Group>

      <Group label={t("templates.editor.button.action")}>
        {compact ? (
          <div className="flex items-center gap-1.5 rounded-md border border-border-2 px-3 py-2 text-text-3 text-sm">
            <LockIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t("templates.editor.button.action")} ·{" "}
              {t("templates.editor.button.actionValue")}
            </span>
          </div>
        ) : (
          <>
            <LockedRow
              label={t("templates.editor.button.does")}
              value={t("templates.editor.button.actionValue")}
            />
            <LockedRow
              label={t("templates.editor.button.destination")}
              value={t("templates.editor.button.systemUrl")}
            />
          </>
        )}
        <p className="text-text-3 text-xs">
          {t("templates.editor.button.actionNote")}
        </p>
      </Group>
    </>
  );
};
