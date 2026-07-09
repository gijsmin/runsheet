import type { useTranslation } from "@runsheet/i18n";

export const categoryLabel = (
  category: string,
  t: ReturnType<typeof useTranslation>,
): string => {
  switch (category) {
    case "workspace":
      return t("roles.permissions.category.workspace");
    case "members":
      return t("roles.permissions.category.members");
    case "roles":
      return t("roles.permissions.category.roles");
    case "events":
      return t("roles.permissions.category.events");
    case "guestlists":
      return t("roles.permissions.category.guestlists");
    case "items":
      return t("roles.permissions.category.items");
    case "attendees":
      return t("roles.permissions.category.attendees");
    case "orders":
      return t("roles.permissions.category.orders");
    case "activity":
      return t("roles.permissions.category.activity");
    default:
      return category;
  }
};
