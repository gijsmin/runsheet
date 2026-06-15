/** Shared development password for seeded app users. */
export const APP_SEED_PASSWORD = "Password123!";

/** Timezone used for seeded event schedules. */
export const APP_SEED_TIMEZONE = "Europe/Amsterdam";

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

/** Events created by the app seed dataset. */
export const APP_SEED_EVENTS = {
  draft: {
    name: "Harbor Lights Festival 2026",
    status: "draft",
  },
  active: {
    name: "Northside Summer Festival",
    status: "active",
  },
  archived: {
    name: "Winter Warehouse Show 2025",
    status: "archived",
  },
  singleDay: {
    name: "Founders Night Showcase",
    status: "active",
  },
} as const;

/** Relative event-date plans expanded by the app seed dataset. */
export const APP_SEED_EVENT_DATE_PLANS = {
  activeFestival: {
    // One ranged "Build-up" window spanning all build-up days (not one per day).
    buildUp: {
      prefix: "Build-up",
      startDayOffset: -10,
      count: 10,
      startHour: 8,
      startMinute: 0,
      endHour: 18,
      endMinute: 0,
      isShowDay: false,
      merge: true,
    },
    show: {
      prefix: "Show Day",
      startDayOffset: 0,
      count: 2,
      startHour: 12,
      startMinute: 0,
      endHour: 23,
      endMinute: 30,
      isShowDay: true,
    },
    // One ranged "Build-off" window spanning all build-off days.
    buildOff: {
      prefix: "Build-off",
      startDayOffset: 2,
      count: 5,
      startHour: 8,
      startMinute: 0,
      endHour: 17,
      endMinute: 0,
      isShowDay: false,
      merge: true,
    },
  },
  singleDayShow: {
    show: {
      prefix: "Show Day",
      startDayOffset: 7,
      count: 1,
      startHour: 18,
      startMinute: 0,
      endHour: 23,
      endMinute: 0,
      isShowDay: true,
    },
  },
  archivedShow: {
    loadIn: {
      prefix: "Load-in",
      startDayOffset: -34,
      count: 1,
      startHour: 10,
      startMinute: 0,
      endHour: 16,
      endMinute: 0,
      isShowDay: false,
    },
    show: {
      prefix: "Show Day",
      startDayOffset: -33,
      count: 2,
      startHour: 17,
      startMinute: 0,
      endHour: 23,
      endMinute: 0,
      isShowDay: true,
    },
    loadOut: {
      prefix: "Load-out",
      startDayOffset: -31,
      count: 1,
      startHour: 9,
      startMinute: 0,
      endHour: 13,
      endMinute: 0,
      isShowDay: false,
    },
  },
} as const;
