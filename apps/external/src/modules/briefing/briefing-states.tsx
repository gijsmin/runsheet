import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { NoticeScreen } from "@/components/notice-screen";

/**
 * Presentational state screens for the non-`ok` briefing outcomes. All copy is
 * generic — the unavailable message gives no enumeration signal (a bad key, a
 * gated attendee, and a missing event all read the same).
 */

export const BriefingLoading = () => (
  <NoticeScreen
    icon={<Spinner className="size-6 text-muted-foreground" />}
    title="Loading your briefing…"
  />
);

export const BriefingUnavailable = () => (
  <NoticeScreen
    title="This briefing isn’t available"
    body="The link may be invalid or no longer active. Check the link you were sent."
  />
);

export const BriefingNotPublished = () => (
  <NoticeScreen
    title="Your briefing isn’t published yet"
    body="It hasn’t been shared yet — please check back later."
  />
);

export const BriefingRateLimited = () => (
  <NoticeScreen
    title="Too many requests"
    body="Please wait a moment, then refresh to try again."
  />
);
