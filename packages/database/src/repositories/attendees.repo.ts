import type { DbClient } from "../types";

export {
  decodeAttendeesCursor,
  encodeAttendeesCursor,
} from "./attendees.cursor";

import { createAttendeesNumberingRepository } from "./attendees.numbering";
import { createAttendeesReadRepository } from "./attendees.read";
import { createAttendeesWriteRepository } from "./attendees.write";

export type {
  AttendeeStatusCountRow,
  AttendeesConnectionArgs,
  AttendeesConnectionCursor,
  AttendeesConnectionPage,
  CreateAttendeeInput,
  ListAttendeesFilter,
  UpdateAttendeeInput,
} from "./attendees.types";

export type AttendeesRepository = ReturnType<typeof createAttendeesRepository>;

/** Repository factory for the `attendees` table. */
export const createAttendeesRepository = (db: DbClient) => ({
  ...createAttendeesWriteRepository(db),
  ...createAttendeesReadRepository(db),
  ...createAttendeesNumberingRepository(db),
});
