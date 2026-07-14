import * as Haptics from "expo-haptics";

/**
 * Semantic haptics for operational feedback. Feature code calls these by intent
 * rather than reaching for expo-haptics directly, so the mapping (and any
 * future reduce-feedback gate) lives in one place. Fire-and-forget: a failed
 * haptic never blocks the action.
 */
export const haptic = {
  /** A write landed locally — check-in done, item issued, attendee approved. */
  success: () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },
  /** A destructive confirm was carried out — discard, decline, logout-discard. */
  warning: () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  },
  /** Submit failed validation. */
  error: () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  },
  /** Neutral confirmation — undo. */
  impact: () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },
};
