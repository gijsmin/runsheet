/** Shared development password for seeded app users. */
export const APP_SEED_PASSWORD = "Password123!";

/** Workspace identity used by the app seed dataset. */
export const APP_SEED_WORKSPACE = {
  name: "Runsheet",
  slug: "runsheet",
} as const;

/** User profiles created by the app seed dataset. */
export const APP_SEED_USERS = {
  admin: {
    email: "admin@runsheet.events",
    firstName: "Admin",
    lastName: "User",
  },
  manager: {
    email: "manager@runsheet.events",
    firstName: "Manager",
    lastName: "User",
  },
  viewer: {
    email: "viewer@runsheet.events",
    firstName: "Viewer",
    lastName: "User",
  },
  creator: {
    email: "creator@runsheet.events",
    firstName: "Creator",
    lastName: "User",
  },
  capture: {
    email: "capture@runsheet.events",
    firstName: "Capture",
    lastName: "User",
  },
} as const;

/**
 * Extra workspaces for the mobile workspace-selection design captures.
 * Memberships attach only to the dedicated capture user so every other seed
 * login keeps its single-workspace auto-select.
 */
export const APP_SEED_EXTRA_WORKSPACES = {
  demo: {
    name: "Runsheet Demo",
    slug: "runsheet-demo",
    eventCount: 3,
    removed: false,
  },
  coastal: {
    name: "Coastal Live Events",
    slug: "coastal-live-events",
    eventCount: 6,
    removed: false,
  },
  harborArts: {
    name: "Harbor Arts Collective",
    slug: "harbor-arts-collective",
    eventCount: 0,
    removed: true,
  },
} as const;

/** Invitation row ids used by the app seed dataset. */
export const APP_SEED_INVITATION_IDS = {
  pending: "b2506982-00ad-4480-bd11-9fa446a85347",
  revoked: "c1783b63-d490-4e66-9715-48d4d7c3346c",
  expired: "0984c703-bd40-4adb-b877-01f673187a99",
} as const;

/** Invitation emails used by the app seed dataset. */
export const APP_SEED_INVITATION_EMAILS = {
  pending: "invitee-pending@runsheet.events",
  revoked: "invitee-revoked@runsheet.events",
  expired: "invitee-expired@runsheet.events",
} as const;

/**
 * Raw invitation tokens used by the app seed dataset.
 *
 * Dev-only: a raw token only produces the seeded `tokenHash` when the
 * dev `TOKEN_SECRET` is in use. In production these constants still seed
 * valid rows, but the tokens are not usable (and the seed is a local workflow).
 */
export const APP_SEED_INVITATION_TOKENS = {
  pending: "Dc6IVzixWCCHxMDnIP5CMN9FbG1IfjTp",
  revoked: "hAqvwGrNBZLZAiR1faJfCtMPlGtpB9d2",
  expired: "Y6RnV2M9vD5r_pc-Sl1IugsEIc3J7LWi",
} as const;
