import type { TranslationKey } from "@runsheet/i18n";
import {
  type BlockCapability,
  type BlockKind,
  isBlockAllowedForType,
  TEMPLATE_BLOCK_REGISTRY,
  type TemplateType,
} from "@runsheet/validation";
import {
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CreditCardIcon,
  FileDownIcon,
  Heading1Icon,
  IdCardIcon,
  ImageIcon,
  LinkIcon,
  type LucideIcon,
  MailIcon,
  MapPinIcon,
  MinusIcon,
  PackageIcon,
  QrCodeIcon,
  ReceiptIcon,
  SparklesIcon,
  SplitIcon,
  SquareMousePointerIcon,
  TableIcon,
  TriangleAlertIcon,
  TypeIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";

type Translate = (key: TranslationKey) => string;

export type BlockSection = "basic" | "media" | "smart";

export type BlockPresentation = {
  kind: BlockKind;
  label: string;
  capability: BlockCapability;
  section: BlockSection;
  icon: LucideIcon;
  disabled: boolean;
};

const ICON_BY_KIND: Partial<Record<BlockKind, LucideIcon>> = {
  section: TypeIcon,
  event_header: CalendarIcon,
  paragraph: TypeIcon,
  heading: Heading1Icon,
  callout: TriangleAlertIcon,
  button: SquareMousePointerIcon,
  divider: MinusIcon,
  image: ImageIcon,
  file_download: FileDownIcon,
  map_link: MapPinIcon,
  link_block: LinkIcon,
  email_button: MailIcon,
  order_button: SquareMousePointerIcon,
  attendee_table: TableIcon,
  attendee_details: UserIcon,
  credential_summary: IdCardIcon,
  assigned_items: PackageIcon,
  confirmation_details: CheckIcon,
  order_summary: ReceiptIcon,
  order_items_table: TableIcon,
  order_deadline: ClockIcon,
  partner_instructions: UsersIcon,
  deadline_notice: BellIcon,
  qr_code: QrCodeIcon,
  payment_summary: CreditCardIcon,
  calendar_invite: CalendarIcon,
  conditional_content: SplitIcon,
};

const SECTION_BY_KIND: Partial<Record<BlockKind, BlockSection>> = {
  paragraph: "basic",
  heading: "basic",
  callout: "basic",
  button: "basic",
  email_button: "basic",
  order_button: "basic",
  divider: "basic",
  image: "media",
  file_download: "media",
  map_link: "media",
  link_block: "basic",
};

// Lists/list items are structure created via the toolbar, not the insert menu.
const MENU_EXCLUDED: ReadonlySet<BlockKind> = new Set([
  "bulletList",
  "orderedList",
  "listItem",
  // Partner orders are operational worksheets, not payments — keep payment
  // framing out of the editor (this future block is unused: NONE allowed types).
  "payment_summary",
]);

const blockLabel = (t: Translate, kind: BlockKind): string =>
  t(`templates.blocks.${kind}` as TranslationKey);

/** The card/insert-menu icon for a block kind (generic text icon as fallback). */
export const iconForKind = (kind: BlockKind): LucideIcon =>
  ICON_BY_KIND[kind] ?? TypeIcon;

/**
 * Type-scoped insert-menu blocks: blocks allowed for the type, plus `future`
 * blocks rendered as disabled. Lists are excluded (toolbar-driven).
 */
export const buildInsertMenuBlocks = (
  templateType: TemplateType,
  t: Translate,
): BlockPresentation[] =>
  TEMPLATE_BLOCK_REGISTRY.filter((entry) => !MENU_EXCLUDED.has(entry.kind))
    .filter(
      (entry) =>
        entry.capability === "future" ||
        entry.allowedTemplateTypes.includes(templateType),
    )
    .map((entry) => ({
      kind: entry.kind,
      label: blockLabel(t, entry.kind),
      capability: entry.capability,
      section: SECTION_BY_KIND[entry.kind] ?? "smart",
      icon: ICON_BY_KIND[entry.kind] ?? SparklesIcon,
      disabled:
        entry.capability === "future" ||
        !isBlockAllowedForType(entry.kind, templateType),
    }));
