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
import { ColorSwatchRow } from "../color-swatch-row";

/** Curated accent presets for an action button (includes the seeded green). */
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

/**
 * Right panel for the selected required action button (attendee email
 * confirmation button). The presentation — label, alignment, width, variant,
 * accent — is editable; the action/destination is server-managed (locked) and
 * the button can't be removed.
 */
export const ActionButtonPanel = ({
  node,
  label,
  accentDefault,
  readOnly,
  onChange,
}: {
  node: ButtonNode;
  label: string;
  accentDefault: string;
  readOnly: boolean;
  onChange: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  const setAttrs = (patch: Partial<ButtonNode["attrs"]>) =>
    onChange({ ...node, attrs: { ...node.attrs, ...patch } });

  const alignmentOptions = buttonAlignmentValues.map((value) => ({
    value,
    label:
      value === "left"
        ? t("templates.editor.button.alignLeft")
        : value === "center"
          ? t("templates.editor.button.alignCenter")
          : t("templates.editor.button.alignRight"),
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
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-border-1 border-b px-4 py-3">
        <span className="font-semibold text-sm text-text-1">{label}</span>
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border-1 overflow-y-auto">
        <Group>
          <p className="text-sm text-text-2">
            {t("templates.editor.button.description")}
          </p>
        </Group>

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
              onValueChange={(widthMode: ButtonWidth) =>
                setAttrs({ widthMode })
              }
            />
          </div>
        </Group>

        <Group label={t("templates.editor.button.style")}>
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
            value={node.attrs.accentColor ?? accentDefault}
            palette={ACCENT_PALETTE}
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
      </div>
    </div>
  );
};

const LockedRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-sm text-text-2">{label}</span>
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border-2 px-2 py-1 text-text-3 text-xs">
      <LockIcon className="size-3" aria-hidden="true" />
      {value}
    </span>
  </div>
);
