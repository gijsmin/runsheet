import {
  AtSign,
  Calendar,
  Hash,
  List,
  type LucideIcon,
  Phone,
  SquareCheck,
  Tag,
  Type,
  User,
} from "lucide-react";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/**
 * Leading row icons for the QuickFields one-field-per-row list (USER-DIRECTED).
 * Purely presentational: a muted lucide glyph that hints at a field's shape.
 * Core identity fields are mapped by name; custom fields by their 0026 type
 * (`CustomFieldRecord["type"]`, the UPPERCASE GraphQL enum). Icons never gate
 * behavior; the backend stays authoritative.
 */

/** Core identity-field icons (name / email / guestlist). */
export const coreFieldIcon = {
  name: User,
  email: AtSign,
  guestlist: Tag,
} as const satisfies Record<string, LucideIcon>;

/** Icon for a custom field, keyed by its 0026 type. */
export const customFieldIcon = (
  type: CustomFieldRecord["type"],
): LucideIcon => {
  switch (type) {
    case "EMAIL":
      return AtSign;
    case "PHONE":
      return Phone;
    case "NUMBER":
      return Hash;
    case "DATE":
      return Calendar;
    case "SELECT":
    case "MULTI_SELECT":
      return List;
    case "CHECKBOX":
      return SquareCheck;
    default:
      // TEXT / LONG_TEXT and any future text-like type.
      return Type;
  }
};
