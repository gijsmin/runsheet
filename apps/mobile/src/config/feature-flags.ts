/**
 * Build-time feature flags for staged rollout of larger mobile surfaces. Plain
 * typed constants — NOT a remote flag platform, and never security-sensitive
 * (the server stays the sole authority on permissions). A disabled flag must
 * leave no reachable route or dead UI. Remove a flag once its surface is
 * stable.
 */
export type FeatureFlags = {
  /** Width-class shell: landscape, tablet widths, max-width containers. */
  mobileResponsiveShell: boolean;
  /** List + detail split view at expanded widths. Requires the responsive shell. */
  mobileTabletSplitView: boolean;
  /** Translucent navigation chrome (tab bar, action bar). Opaque when off. */
  mobileGlassChrome: boolean;
  /** Attendee item read + write surfaces. */
  mobileItemManagement: boolean;
  /** Attendee approve / decline from the detail screen. */
  mobileAttendeeApproval: boolean;
};

export const featureFlags: FeatureFlags = {
  mobileResponsiveShell: true,
  mobileTabletSplitView: false,
  mobileGlassChrome: false,
  mobileItemManagement: false,
  mobileAttendeeApproval: false,
};
