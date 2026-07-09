import type { useTranslation } from "@runsheet/i18n";
import type {
  FieldType,
  OptionDraft,
} from "@/modules/guestlists/lib/guestlist-form";

export type Translate = ReturnType<typeof useTranslation>;

export type FieldDraft = {
  label: string;
  type: FieldType;
  description: string;
  required: boolean;
  pinned: boolean;
  /** Partner order portals may collect this field (spec 0032 D10 send gate). */
  portalEditable: boolean;
  defaultValue: string;
  options: OptionDraft[];
};

export type FieldErrors = Partial<
  Record<"label" | "options" | "defaultValue" | "form", string>
>;
