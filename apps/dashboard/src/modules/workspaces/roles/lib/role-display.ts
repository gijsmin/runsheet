import type { useTranslation } from "@runsheet/i18n";

type Translate = ReturnType<typeof useTranslation>;

/**
 * Resolve a workspace role's description for display:
 * prefer the role's own description, fall back to key-based defaults from i18n.
 */
export const getWorkspaceRoleDescription = (
  role: { description?: string | null; key?: string | null },
  t: Translate,
): string => {
  if (role.description) return role.description;
  switch (role.key) {
    case "owner":
      return t("members.workspaceRole.descriptions.owner");
    case "admin":
      return t("members.workspaceRole.descriptions.admin");
    case "event_creator":
      return t("members.workspaceRole.descriptions.eventCreator");
    case "guestlist_manager":
      return t("members.workspaceRole.descriptions.guestlistManager");
    case "checkin_staff":
      return t("members.workspaceRole.descriptions.checkinStaff");
    case "viewer":
      return t("members.workspaceRole.descriptions.viewer");
    default:
      return t("members.workspaceRole.descriptions.custom");
  }
};
