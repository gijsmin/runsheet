import type { AttendeeStatus, Repositories } from "@runsheet/database";
import type { SeededGuestlist } from "./guestlists";

const FIRST_NAMES = [
  "Lina",
  "Marcus",
  "Hannah",
  "Sebastián",
  "Kofi",
  "Mei",
  "Inés",
  "Yuki",
  "Omar",
  "Freya",
  "Diego",
  "Aisha",
  "Noah",
  "Priya",
  "Tomás",
  "Zara",
] as const;

const LAST_NAMES = [
  "Brandt",
  "Aelbrecht",
  "Quiroga",
  "Asante",
  "Chen",
  "Carvalho",
  "Tanaka",
  "Haddad",
  "Larsen",
  "Okafor",
  "Rossi",
  "Nakamura",
  "Silva",
  "Kapoor",
  "Berg",
  "Costa",
] as const;

/** Deterministic, well-spread name from a global attendee index. */
const nameAt = (index: number): string =>
  `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[(index * 7) % LAST_NAMES.length]}`;

const emailAt = (index: number): string =>
  `${FIRST_NAMES[index % FIRST_NAMES.length]}.${LAST_NAMES[(index * 7) % LAST_NAMES.length]}.${index}@example.com`.toLowerCase();

/** Deterministic status mix per guestlist: ~70% approved, ~20% pending, ~10% declined. */
const statusAt = (index: number): AttendeeStatus => {
  const slot = index % 10;
  if (slot < 7) return "approved";
  if (slot < 9) return "pending";
  return "declined";
};

/**
 * Seeds attendees across the event's guestlists with a realistic status mix.
 * No-op when the event already has attendees, so reseeding never duplicates.
 * `display_number` is allocated sequentially (single-threaded seed, fresh event).
 */
export const seedAppAttendees = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    guestlists: readonly SeededGuestlist[];
    createdBy: string;
  },
): Promise<void> => {
  const existing = await repos.attendees.listForEvent({
    eventId: args.eventId,
  });
  if (existing.length > 0) return;

  let displayNumber = 0;
  let index = 0;
  for (const { guestlist, fixture } of args.guestlists) {
    for (let n = 0; n < fixture.attendeeCount; n++) {
      displayNumber += 1;
      await repos.attendees.create({
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        guestlistId: guestlist.id,
        displayNumber,
        name: nameAt(index),
        email: emailAt(index),
        status: statusAt(n),
        createdByUserId: args.createdBy,
      });
      index += 1;
    }
  }
};
