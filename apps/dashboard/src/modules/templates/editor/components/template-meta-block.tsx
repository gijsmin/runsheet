import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import type { TemplateType } from "@runsheet/validation";
import { CloudIcon, Link2Icon, LockIcon } from "lucide-react";
import type { ReactNode } from "react";
import { TemplateLastEditedCell } from "../../components/template-list-view/template-last-edited-cell";
import { TemplateTypeSection } from "./template-type-section";

const SectionLabel = ({ children }: { children: string }) => (
  <p className="font-medium text-[12px] text-text-3 uppercase tracking-wide">
    {children}
  </p>
);

const MetaRow = ({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) => (
  <div className="flex items-center justify-between gap-2">
    <span className="inline-flex items-center gap-1.5 text-text-3 text-xs">
      {icon}
      {label}
    </span>
    {children}
  </div>
);

export type TemplateMetaBlockProps = {
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  /** Number of guestlists that reference this template. */
  referencedCount: number;
  /** ISO timestamp of the last server save, or null for an unsaved template. */
  lastSavedAt: string | null;
  disabled: boolean;
};

/**
 * Bottom "Template" metadata block of the styles panel: the (locked) template
 * type, how many guestlists reference it, and when it was last saved. When the
 * type is unlocked it falls back to the editable type selector. Mirrors the v2
 * Template-styles panel footer.
 */
export const TemplateMetaBlock = ({
  typeValue,
  onTypeChange,
  typeLocked,
  referencedCount,
  lastSavedAt,
  disabled,
}: TemplateMetaBlockProps) => {
  const t = useTranslation();
  return (
    <section className="flex flex-col gap-2.5">
      <SectionLabel>{t("templates.properties.metaHeading")}</SectionLabel>
      {typeLocked ? (
        <MetaRow
          icon={<LockIcon className="size-3.5" aria-hidden="true" />}
          label={t("templates.detail.typeLabel")}
        >
          <span className="text-text-2 text-xs">
            {`${t(`templates.types.${typeValue}` as TranslationKey)} · ${t(
              "templates.properties.locked",
            )}`}
          </span>
        </MetaRow>
      ) : (
        <TemplateTypeSection
          value={typeValue}
          onChange={onTypeChange}
          locked={false}
          disabled={disabled}
        />
      )}
      <MetaRow
        icon={<Link2Icon className="size-3.5" aria-hidden="true" />}
        label={t("templates.properties.referencedByRow")}
      >
        <span className="text-text-2 text-xs">
          {referencedCount > 0
            ? t("templates.properties.referencedByValue", {
                count: referencedCount,
              })
            : t("templates.properties.notReferenced")}
        </span>
      </MetaRow>
      <MetaRow
        icon={<CloudIcon className="size-3.5" aria-hidden="true" />}
        label={t("templates.properties.lastSavedRow")}
      >
        {lastSavedAt ? (
          <TemplateLastEditedCell value={lastSavedAt} />
        ) : (
          <span className="text-text-2 text-xs">
            {t("templates.properties.notSavedYet")}
          </span>
        )}
      </MetaRow>
    </section>
  );
};
