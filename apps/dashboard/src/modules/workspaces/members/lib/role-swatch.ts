/**
 * Returns the Tailwind class for the colored dot rendered next to a workspace
 * role label. Maps the well-known seeded role keys to v2.5 status swatches;
 * unknown or custom roles (where `key` is `null`) fall back to neutral gray.
 */
export const getRoleSwatchClass = (roleKey: string | null): string => {
  switch (roleKey) {
    case "owner":
      return "bg-status-orange";
    case "admin":
      return "bg-brand";
    case "event_manager":
      return "bg-status-purple";
    default:
      return "bg-status-gray";
  }
};
