import { Redirect, useLocalSearchParams } from "expo-router";
import { featureFlags } from "@/config/feature-flags";
import { AttendeeDetailView } from "@/features/attendees/components/attendee-detail-view";
import { useSplitView } from "@/ui/layout/use-width-class";

// Expo Router requires default exports for route files.
export default function AttendeeDetailScreen() {
  const { attendeeId } = useLocalSearchParams<{ attendeeId: string }>();
  const splitCapable = useSplitView();
  // On expanded iPad widths the detail lives in the overview's right pane —
  // this route only carries deep links and a detail pushed before a rotation.
  if (featureFlags.mobileTabletSplitView && splitCapable && attendeeId) {
    return (
      <Redirect
        href={{ pathname: "/attendees", params: { selected: attendeeId } }}
      />
    );
  }
  return <AttendeeDetailView localId={attendeeId ?? ""} />;
}
