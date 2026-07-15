import { useLocalSearchParams } from "expo-router";
import { AttendeeDetailView } from "@/features/attendees/components/attendee-detail-view";

// Expo Router requires default exports for route files.
export default function AttendeeDetailScreen() {
  const { attendeeId } = useLocalSearchParams<{ attendeeId: string }>();
  return <AttendeeDetailView localId={attendeeId ?? ""} />;
}
