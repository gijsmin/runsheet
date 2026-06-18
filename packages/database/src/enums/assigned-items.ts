/**
 * Canonical issue-source set, stored in full for forward-compat (0035). The MVP
 * writes only `internal` (attendee-detail issuing path) and `check_in` (the
 * future dedicated check-in page); `portal_download` / `briefing_page_download`
 * are reserved for the downloads/Briefing spec and written by neither path here.
 */
export const issueSourceValues = [
  "check_in",
  "internal",
  "portal_download",
  "briefing_page_download",
] as const;
export type IssueSource = (typeof issueSourceValues)[number];

/**
 * Polymorphic actor type shared by item issuing and check-in records. The MVP
 * writes `user` (a person acts) and `system` (programmatic); `partner_contact`
 * is stored for forward-compat with portal-download issuing. The matching
 * `*_actor_id` columns carry no FK because the actor is polymorphic.
 */
export const issuedByActorTypeValues = [
  "user",
  "system",
  "partner_contact",
] as const;
export type IssuedByActorType = (typeof issuedByActorTypeValues)[number];
