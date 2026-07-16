import type {
  EventBlueprint,
  GuestlistBlueprint,
  ItemBlueprint,
} from "../lib/blueprint";
import { addDays, atTime, saturdayWeeksAhead } from "../lib/calendar";
import {
  artistExtraFields,
  baseCustomFields,
  crewExtraFields,
  northsideCrewFields,
  northsideGuestFields,
  pressExtraFields,
} from "./custom-fields";

// ---------------------------------------------------------------------------
// Multi-date festival — the showcase event. Exactly four event dates:
// one ~1.5-week build-up window, two show days (Saturday + Sunday), one 5-day
// build-off window. Created ~6 weeks ago; the show weekend is ~4 weeks out.
// ---------------------------------------------------------------------------

const festivalItems: readonly ItemBlueprint[] = [
  {
    name: "Backstage Wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: ["artists", "crew", "press"],
    limit: { mode: "unlimited" },
    color: "#7C3AED",
    icon: "wristband",
  },
  {
    name: "Crew Wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: "all",
    guestlistRefs: ["crew", "volunteers"],
    limit: { mode: "unlimited" },
    color: "#2563EB",
    icon: "wristband",
  },
  {
    name: "Artist Wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: ["artists"],
    limit: { mode: "total", total: 60 },
    color: "#DB2777",
    icon: "wristband",
  },
  {
    name: "Crew Parking",
    category: "logistics",
    assignmentScope: "attendees",
    dates: "all",
    guestlistRefs: ["crew"],
    limit: { mode: "per_date", perDate: 40 },
    color: "#0891B2",
    icon: "parking",
  },
  {
    name: "Artist Parking",
    category: "logistics",
    assignmentScope: "attendees",
    dates: ["sat", "sun"],
    guestlistRefs: ["artists"],
    limit: { mode: "per_date", perDate: 15 },
    color: "#0D9488",
    icon: "parking",
  },
  {
    name: "Guest Parking",
    category: "logistics",
    assignmentScope: "attendees_and_orders",
    dates: ["sat", "sun"],
    guestlistRefs: ["guests", "sponsors"],
    limit: { mode: "per_date", perDate: 80 },
    color: "#65A30D",
    icon: "parking",
  },
  {
    name: "Entrance Ticket",
    category: "access",
    assignmentScope: "attendees",
    dates: ["sat", "sun"],
    guestlistRefs: [],
    limit: { mode: "per_date", perDate: 1500 },
    color: "#EA580C",
    icon: "ticket",
  },
  {
    name: "Build-up Wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: ["buildup"],
    guestlistRefs: ["crew", "volunteers"],
    limit: { mode: "unlimited" },
    color: "#CA8A04",
    icon: "wristband",
  },
  {
    name: "Build-off Wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: ["buildoff"],
    guestlistRefs: ["crew", "volunteers"],
    limit: { mode: "unlimited" },
    color: "#9A3412",
    icon: "wristband",
  },
  {
    name: "Drink tokens",
    category: "voucher",
    assignmentScope: "attendees_and_orders",
    dates: ["sat", "sun"],
    guestlistRefs: ["guests", "artists", "sponsors", "crew"],
    limit: { mode: "per_date", perDate: 4 },
    color: "#DC2626",
    icon: "drink",
  },
  {
    name: "Crew meal",
    category: "voucher",
    assignmentScope: "attendees",
    dates: ["sat"],
    guestlistRefs: [],
    limit: { mode: "per_date", perDate: 1 },
    color: "#16A34A",
    icon: "meal",
  },
  {
    name: "VIP Wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: ["sun"],
    guestlistRefs: [],
    limit: { mode: "total", total: 200 },
    color: "#5B5BD6",
    icon: "wristband",
  },
  {
    name: "Parking pass",
    category: "logistics",
    assignmentScope: "attendees",
    dates: ["sun"],
    guestlistRefs: [],
    limit: { mode: "per_date", perDate: 80 },
    color: "#65A30D",
    icon: "parking",
  },
  {
    name: "Meal Voucher",
    category: "voucher",
    assignmentScope: "attendees_and_orders",
    dates: "all",
    guestlistRefs: ["crew", "artists", "volunteers"],
    limit: { mode: "per_date", perDate: 1 },
    color: "#16A34A",
    icon: "meal",
  },
];

const festivalGuestlists: readonly GuestlistBlueprint[] = [
  {
    ref: "crew",
    name: "Crew",
    codePrefix: "CRW",
    color: "#2563EB",
    attendeeCount: 60,
    itemNames: [
      "Crew Wristband",
      "Backstage Wristband",
      "Build-up Wristband",
      "Build-off Wristband",
      "Crew Parking",
      "Meal Voucher",
      "Drink tokens",
    ],
    extraCustomFields: crewExtraFields,
  },
  {
    ref: "artists",
    name: "Artists",
    codePrefix: "ART",
    color: "#DB2777",
    attendeeCount: 35,
    itemNames: [
      "Artist Wristband",
      "Backstage Wristband",
      "Artist Parking",
      "Drink tokens",
      "Meal Voucher",
    ],
    extraCustomFields: artistExtraFields,
  },
  {
    ref: "guests",
    name: "Guests",
    codePrefix: "GST",
    color: "#0891B2",
    attendeeCount: 180,
    itemNames: ["Entrance Ticket", "Guest Parking", "Drink tokens"],
  },
  {
    ref: "press",
    name: "Press",
    codePrefix: "PRS",
    color: "#7C3AED",
    attendeeCount: 15,
    itemNames: ["Entrance Ticket", "Backstage Wristband"],
    extraCustomFields: pressExtraFields,
  },
  {
    ref: "sponsors",
    name: "Sponsors",
    codePrefix: "SPN",
    color: "#CA8A04",
    attendeeCount: 40,
    itemNames: ["Entrance Ticket", "Guest Parking", "Drink tokens"],
  },
  {
    ref: "volunteers",
    name: "Volunteers",
    codePrefix: "VOL",
    color: "#16A34A",
    attendeeCount: 100,
    itemNames: [
      "Crew Wristband",
      "Build-up Wristband",
      "Build-off Wristband",
      "Meal Voucher",
    ],
  },
];

const buildFestival = (): EventBlueprint => {
  // Explicit show weekend (2026-05-16 / -17, a Saturday & Sunday) so the seeded
  // briefing demo reads "Saturday 16 May" / "Sunday 17 May" and matches the
  // Upclose 2026 design copy, independent of when the seed runs.
  const sat = new Date(2026, 4, 16);
  const sun = addDays(sat, 1);
  return {
    ref: "festival",
    name: "Upclose 2026",
    status: "active",
    timezone: "Europe/Amsterdam",
    location: "Spaarnwoude event terrain",
    createdDaysAgo: 42,
    dates: [
      {
        ref: "buildup",
        name: "Build-up",
        isShowDay: false,
        startsAt: atTime(addDays(sat, -12), 8),
        endsAt: atTime(addDays(sat, -2), 18),
      },
      {
        ref: "sat",
        name: "Show 1",
        isShowDay: true,
        startsAt: atTime(sat, 12),
        endsAt: atTime(sat, 23, 30),
      },
      {
        ref: "sun",
        name: "Show 2",
        isShowDay: true,
        startsAt: atTime(sun, 12),
        endsAt: atTime(sun, 23, 30),
      },
      {
        ref: "buildoff",
        name: "Build-off",
        isShowDay: false,
        startsAt: atTime(addDays(sun, 1), 8),
        endsAt: atTime(addDays(sun, 5), 17),
      },
    ],
    guestlists: festivalGuestlists,
    items: festivalItems,
    customFields: baseCustomFields,
  };
};

// ---------------------------------------------------------------------------
// Northside Summer Festival — the mobile-app demo event. Its three dates are
// anchored to the seed run: build-up yesterday, Show Day 1 today (window
// covering "now" so the app's Today chip shows), Show Day 2 tomorrow. Every
// state in the approved mobile designs is reproduced by named attendees with
// fixed check-ins, custom values, relations, and item assignments.
// ---------------------------------------------------------------------------

const northsideItems: readonly ItemBlueprint[] = [
  {
    name: "Day crew pass",
    category: "access",
    assignmentScope: "attendees",
    dates: "all",
    guestlistRefs: ["crew", "volunteers"],
    limit: { mode: "unlimited" },
    color: "#4673d7",
    icon: "wristband",
  },
  {
    name: "Meal voucher",
    category: "voucher",
    assignmentScope: "attendees",
    dates: "all",
    guestlistRefs: ["crew", "volunteers", "artists"],
    limit: { mode: "per_date", perDate: 5 },
    color: "#15824B",
    icon: "meal",
  },
  {
    name: "Drink tokens",
    category: "voucher",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: [],
    limit: { mode: "unlimited" },
    color: "#C8362D",
    icon: "drink",
  },
  {
    name: "Crew t-shirt",
    category: "merch",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: ["crew"],
    limit: { mode: "unlimited" },
    color: "#475567",
    icon: "tshirt",
  },
  {
    name: "Rigging certification badge",
    category: "access",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: ["crew"],
    limit: { mode: "unlimited" },
    color: "#A8541C",
    icon: "key",
  },
  {
    name: "Parking permit",
    category: "access",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: ["crew"],
    limit: { mode: "total", total: 2 },
    color: "#65A30D",
    icon: "parking",
  },
  {
    name: "VIP wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: [],
    limit: { mode: "unlimited" },
    color: "#CD9843",
    icon: "wristband",
  },
];

const northsideGuestlists: readonly GuestlistBlueprint[] = [
  {
    ref: "crew",
    name: "Crew",
    codePrefix: "CRW",
    color: "#4673d7",
    attendeeCount: 5,
    itemNames: ["Day crew pass", "Drink tokens", "Crew t-shirt"],
    extraCustomFields: northsideCrewFields,
    namedAttendees: [
      {
        name: "Yuki Aelbrecht",
        status: "approved",
        email: "yuki@example.com",
        dateRefs: ["buildup", "show1", "show2"],
        customValues: {
          role: "Rigging technician",
          access: ["Backstage", "Production yard"],
          arrival: "06:30",
        },
        remarks: [
          "On site from Build-up Day 2 for the rigging build. Confirm tower access before Show Day 1.",
        ],
        related: [
          { name: "Sven Aalto", relationType: "Driver" },
          { name: "Mara Okonkwo", relationType: "Plus-one" },
        ],
        checkIns: [{ dateRef: "buildup", hour: 6, minute: 34 }],
      },
      {
        name: "Sven Aalto",
        status: "approved",
        dateRefs: ["buildup", "show1"],
        checkIns: [{ dateRef: "buildup", hour: 6, minute: 34 }],
      },
      {
        name: "Mara Okonkwo",
        status: "approved",
        dateRefs: ["show1"],
      },
      {
        name: "Diego Marchetti",
        status: "approved",
        dateRefs: ["buildup", "show1", "show2"],
        checkIns: [{ dateRef: "buildup", hour: 6, minute: 41 }],
        assignments: [
          { itemName: "Day crew pass", issuedQuantity: 1 },
          { itemName: "Drink tokens", quantity: 3, issuedQuantity: 2 },
          { itemName: "VIP wristband", issuedQuantity: 1 },
          { itemName: "Rigging certification badge", status: "pending" },
          { itemName: "Crew t-shirt", issuedQuantity: 1 },
          { itemName: "Parking permit", quantity: 2 },
        ],
      },
    ],
  },
  {
    ref: "guests",
    name: "Guests",
    codePrefix: "GST",
    color: "#775ed4",
    attendeeCount: 5,
    itemNames: ["Drink tokens"],
    extraCustomFields: northsideGuestFields,
    namedAttendees: [
      {
        name: "Leo Fenn",
        status: "pending",
        dateRefs: ["show1"],
        customValues: {
          invited_by: "Marketing · Elena Vos",
          access: ["General", "Bar"],
          plus_one: true,
        },
      },
      {
        name: "Tomás Reyes",
        status: "approved",
        dateRefs: ["show1"],
      },
    ],
  },
  {
    ref: "artists",
    name: "Artists",
    codePrefix: "ART",
    color: "#c3609a",
    attendeeCount: 3,
    itemNames: ["Drink tokens"],
    namedAttendees: [
      {
        name: "Nadia Roux",
        status: "approved",
        dateRefs: ["show1"],
        checkIns: [{ dateRef: "show1", hour: 13, minute: 12 }],
      },
      {
        name: "Kai Lindqvist",
        status: "declined",
        dateRefs: ["show1"],
      },
    ],
  },
  {
    ref: "vip",
    name: "VIP",
    codePrefix: "VIP",
    color: "#cd9843",
    attendeeCount: 3,
    itemNames: ["VIP wristband", "Drink tokens"],
    namedAttendees: [
      {
        name: "Priya Nair",
        status: "approved",
        dateRefs: ["show1"],
        checkIns: [{ dateRef: "show1", hour: 18, minute: 40 }],
      },
    ],
  },
  {
    ref: "volunteers",
    name: "Volunteers",
    codePrefix: "VOL",
    color: "#4c9c87",
    attendeeCount: 4,
    itemNames: ["Day crew pass", "Drink tokens"],
    namedAttendees: [
      {
        name: "Amara Diallo",
        status: "approved",
        email: "amara@example.com",
        dateRefs: ["buildup", "show1"],
        checkIns: [{ dateRef: "buildup", hour: 7, minute: 5 }],
        assignments: [
          { itemName: "Day crew pass", issuedQuantity: 1 },
          { itemName: "Meal voucher", dateRef: "show1" },
        ],
      },
    ],
  },
];

const buildNorthside = (now: Date): EventBlueprint => {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return {
    ref: "northside",
    name: "Northside Summer Festival",
    status: "active",
    timezone: "Europe/Amsterdam",
    location: "Northside Park",
    createdDaysAgo: 21,
    dates: [
      {
        ref: "buildup",
        name: "Build-up Day 2",
        isShowDay: false,
        startsAt: atTime(addDays(today, -1), 6),
        endsAt: atTime(addDays(today, -1), 22),
      },
      {
        ref: "show1",
        name: "Show Day 1",
        isShowDay: true,
        startsAt: atTime(today, 0, 30),
        endsAt: atTime(today, 23, 30),
      },
      {
        ref: "show2",
        name: "Show Day 2",
        isShowDay: true,
        startsAt: atTime(addDays(today, 1), 12),
        endsAt: atTime(addDays(today, 1), 23, 30),
      },
    ],
    guestlists: northsideGuestlists,
    items: northsideItems,
    customFields: [],
  };
};

// ---------------------------------------------------------------------------
// Single-date show.
// ---------------------------------------------------------------------------

const singleItems: readonly ItemBlueprint[] = [
  {
    name: "Entrance Ticket",
    category: "access",
    assignmentScope: "attendees",
    dates: ["show"],
    guestlistRefs: [],
    limit: { mode: "per_date", perDate: 400 },
    color: "#EA580C",
    icon: "ticket",
  },
  {
    name: "Backstage Wristband",
    category: "access",
    assignmentScope: "attendees",
    dates: "none",
    guestlistRefs: ["artists", "crew", "press"],
    limit: { mode: "unlimited" },
    color: "#7C3AED",
    icon: "wristband",
  },
  {
    name: "Guest Parking",
    category: "logistics",
    assignmentScope: "attendees_and_orders",
    dates: ["show"],
    guestlistRefs: ["guests", "sponsors"],
    limit: { mode: "per_date", perDate: 60 },
    color: "#65A30D",
    icon: "parking",
  },
  {
    name: "Drink Tokens",
    category: "voucher",
    assignmentScope: "attendees_and_orders",
    dates: ["show"],
    guestlistRefs: ["guests", "artists"],
    limit: { mode: "per_date", perDate: 3 },
    color: "#DC2626",
    icon: "drink",
  },
  {
    name: "Meal Voucher",
    category: "voucher",
    assignmentScope: "attendees",
    dates: ["show"],
    guestlistRefs: ["crew", "artists"],
    limit: { mode: "per_date", perDate: 1 },
    color: "#16A34A",
    icon: "meal",
  },
];

const singleGuestlists: readonly GuestlistBlueprint[] = [
  {
    ref: "crew",
    name: "Crew",
    codePrefix: "CRW",
    color: "#2563EB",
    attendeeCount: 12,
    itemNames: ["Backstage Wristband", "Meal Voucher"],
    extraCustomFields: crewExtraFields,
  },
  {
    ref: "artists",
    name: "Artists",
    codePrefix: "ART",
    color: "#DB2777",
    attendeeCount: 8,
    itemNames: ["Backstage Wristband", "Drink Tokens", "Meal Voucher"],
    extraCustomFields: artistExtraFields,
  },
  {
    ref: "guests",
    name: "Guests",
    codePrefix: "GST",
    color: "#0891B2",
    attendeeCount: 40,
    itemNames: ["Entrance Ticket", "Guest Parking", "Drink Tokens"],
  },
  {
    ref: "press",
    name: "Press",
    codePrefix: "PRS",
    color: "#7C3AED",
    attendeeCount: 4,
    itemNames: ["Entrance Ticket", "Backstage Wristband"],
    extraCustomFields: pressExtraFields,
  },
  {
    ref: "sponsors",
    name: "Sponsors",
    codePrefix: "SPN",
    color: "#CA8A04",
    attendeeCount: 6,
    itemNames: ["Entrance Ticket", "Guest Parking"],
  },
];

const buildSingle = (now: Date): EventBlueprint => {
  const show = saturdayWeeksAhead(now, 2);
  return {
    ref: "single",
    name: "Riverside Live Sessions",
    status: "active",
    timezone: "Europe/Amsterdam",
    location: "Paradiso, Amsterdam",
    createdDaysAgo: 28,
    dates: [
      {
        ref: "show",
        name: "Show",
        isShowDay: true,
        startsAt: atTime(show, 18),
        endsAt: atTime(show, 23, 30),
      },
    ],
    guestlists: singleGuestlists,
    items: singleItems,
    customFields: baseCustomFields,
  };
};

// ---------------------------------------------------------------------------
// Minimal draft (no dates) and archived (past dates) events for state coverage.
// ---------------------------------------------------------------------------

const buildDraft = (): EventBlueprint => ({
  ref: "draft",
  name: "Aurora Festival 2027",
  status: "draft",
  timezone: "Europe/Amsterdam",
  location: "TBC",
  createdDaysAgo: 9,
  dates: [],
  guestlists: [
    {
      ref: "guests",
      name: "Guests",
      codePrefix: "GST",
      color: "#0891B2",
      attendeeCount: 6,
      itemNames: ["Entrance Ticket"],
    },
    {
      ref: "crew",
      name: "Crew",
      codePrefix: "CRW",
      color: "#2563EB",
      attendeeCount: 3,
      itemNames: ["Backstage Wristband"],
      extraCustomFields: crewExtraFields,
    },
  ],
  // No dates => every item must be not date-specific.
  items: [
    {
      name: "Backstage Wristband",
      category: "access",
      assignmentScope: "attendees",
      dates: "none",
      guestlistRefs: ["crew"],
      limit: { mode: "unlimited" },
      color: "#7C3AED",
      icon: "wristband",
    },
    {
      name: "Entrance Ticket",
      category: "access",
      assignmentScope: "attendees",
      dates: "none",
      guestlistRefs: [],
      limit: { mode: "total", total: 100 },
      color: "#EA580C",
      icon: "ticket",
    },
  ],
  customFields: baseCustomFields,
});

const buildArchived = (now: Date): EventBlueprint => {
  // Archived = a cancelled upcoming event: show weekend in the (near) future,
  // but the event was created and then archived in the past.
  const show1 = saturdayWeeksAhead(now, 1);
  const show2 = addDays(show1, 1);
  return {
    ref: "archived",
    name: "Harbor Nights",
    status: "archived",
    timezone: "Europe/Amsterdam",
    location: "Loods 6, Amsterdam",
    createdDaysAgo: 70,
    archivedDaysAgo: 30,
    dates: [
      {
        ref: "show1",
        name: "Show Day 1",
        isShowDay: true,
        startsAt: atTime(show1, 18),
        endsAt: atTime(show1, 23, 30),
      },
      {
        ref: "show2",
        name: "Show Day 2",
        isShowDay: true,
        startsAt: atTime(show2, 18),
        endsAt: atTime(show2, 23, 30),
      },
    ],
    guestlists: [
      {
        ref: "guests",
        name: "Guests",
        codePrefix: "GST",
        color: "#0891B2",
        attendeeCount: 8,
        itemNames: ["Entrance Ticket"],
      },
      {
        ref: "crew",
        name: "Crew",
        codePrefix: "CRW",
        color: "#2563EB",
        attendeeCount: 4,
        itemNames: ["Backstage Wristband", "Entrance Ticket"],
        extraCustomFields: crewExtraFields,
      },
    ],
    items: [
      {
        name: "Entrance Ticket",
        category: "access",
        assignmentScope: "attendees",
        dates: "all",
        guestlistRefs: [],
        limit: { mode: "per_date", perDate: 200 },
        color: "#EA580C",
        icon: "ticket",
      },
      {
        name: "Backstage Wristband",
        category: "access",
        assignmentScope: "attendees",
        dates: "none",
        guestlistRefs: ["crew"],
        limit: { mode: "unlimited" },
        color: "#7C3AED",
        icon: "wristband",
      },
    ],
    customFields: baseCustomFields,
  };
};

// ---------------------------------------------------------------------------
// Empty event — one show day today, zero guestlists/attendees/items. The
// mobile empty-roster design fixture (ios-empty-attendees).
// ---------------------------------------------------------------------------

const buildEmptyLaunch = (now: Date): EventBlueprint => {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return {
    ref: "emptyLaunch",
    name: "Harbor Nights Launch",
    status: "active",
    timezone: "Europe/Amsterdam",
    location: "Harbor Docks, Amsterdam",
    createdDaysAgo: 3,
    dates: [
      {
        ref: "show1",
        name: "Show Day 1",
        isShowDay: true,
        startsAt: atTime(today, 18),
        endsAt: atTime(today, 23, 30),
      },
    ],
    guestlists: [],
    items: [],
    customFields: [],
  };
};

/** The six seeded events, with dates resolved relative to `now`. */
export const buildEventBlueprints = (now: Date): readonly EventBlueprint[] => [
  buildFestival(),
  buildNorthside(now),
  buildSingle(now),
  buildDraft(),
  buildArchived(now),
  buildEmptyLaunch(now),
];
