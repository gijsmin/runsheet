import type { TranslationKey } from "@runsheet/i18n";
import {
  FileTextIcon,
  type LucideIcon,
  MailIcon,
  PackageIcon,
  ReceiptIcon,
} from "lucide-react";
import { TEMPLATE_TYPES, type TemplateType } from "../components/types";

/**
 * UI metadata for a template type — the single source of truth that feeds the
 * table icon tiles, the type badge, the type filter, the create menu/sheet, the
 * empty-state cards, and the mobile rows. Copy stays as i18n keys (resolved by
 * callers, since `@runsheet/ui` can't import i18n); colors use the v2.5 "item
 * label" category palette for dots/tiles, never the lifecycle status tones.
 */
export type TemplateTypeUi = {
  /** Lucide component reference; render as `<Icon />` at the call site. */
  icon: LucideIcon;
  /** Category dot color for the item-label type badge. */
  dotClassName: string;
  /** Icon-tile tint (soft background + foreground). */
  tileClassName: string;
  /** `templates.types.<type>` */
  labelKey: TranslationKey;
  /** `templates.create.descriptions.<type>` */
  createDescriptionKey: TranslationKey;
};

export const TEMPLATE_TYPE_UI: Record<TemplateType, TemplateTypeUi> = {
  ATTENDEE_EMAIL: {
    icon: MailIcon,
    dotClassName: "bg-brand",
    tileClassName: "bg-brand-soft text-brand-soft-fg",
    labelKey: "templates.types.attendee_email",
    createDescriptionKey: "templates.create.descriptions.attendee_email",
  },
  ORDER_EMAIL: {
    icon: ReceiptIcon,
    dotClassName: "bg-status-orange",
    tileClassName: "bg-status-orange-soft text-status-orange-fg",
    labelKey: "templates.types.order_email",
    createDescriptionKey: "templates.create.descriptions.order_email",
  },
  BRIEFING_PAGE: {
    icon: FileTextIcon,
    dotClassName: "bg-status-purple",
    tileClassName: "bg-status-purple-soft text-status-purple-fg",
    labelKey: "templates.types.briefing_page",
    createDescriptionKey: "templates.create.descriptions.briefing_page",
  },
  ORDER_PAGE: {
    icon: PackageIcon,
    dotClassName: "bg-status-green",
    tileClassName: "bg-status-green-soft text-status-green-fg",
    labelKey: "templates.types.order_page",
    createDescriptionKey: "templates.create.descriptions.order_page",
  },
};

/**
 * Display order for the type filter, create menu/sheet, and empty-state grid —
 * the canonical type order (emails first, then pages).
 */
export const TEMPLATE_TYPE_ORDER = TEMPLATE_TYPES;
