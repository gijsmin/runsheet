import {
  BadgeIcon,
  BoxIcon,
  CupSodaIcon,
  type LucideIcon,
  ParkingMeterIcon,
  TicketIcon,
  UtensilsIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  ticket: TicketIcon,
  badge: BadgeIcon,
  utensils: UtensilsIcon,
  "parking-circle": ParkingMeterIcon,
  box: BoxIcon,
  drink: CupSodaIcon,
};

export const itemCategoryIcon = (key: string): LucideIcon =>
  MAP[key] ?? BoxIcon;
