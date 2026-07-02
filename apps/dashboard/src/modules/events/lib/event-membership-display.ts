import { formatUserName } from "@/lib/format-user-name";
import type { EventMemberOption } from "@/modules/events/api/use-event-membership-options";

/**
 * Combobox label for an event-member option: full name plus email when they
 * differ; falls back to email when no name is set.
 */
export const formatMemberOption = (member: EventMemberOption): string => {
  const name = formatUserName(member.user);
  return name === member.user.email ? name : `${name} ${member.user.email}`;
};
