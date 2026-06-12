/**
 * Maps the attendee activity feed (`useAttendeeActivity` nodes) to the page's
 * compact `HistoryEntry` timeline. Pure — no React, no GraphQL — so it is
 * unit-tested directly. The activity `summary` is already human-readable; we
 * fall back to the shared `activityTypeLabel` when it is blank, and derive the
 * timeline dot tone from the activity `type`.
 */
import type { HistoryEntry } from "@/modules/attendees/components/attendee-detail-page/attendee-detail-view-model";
import { activityTypeLabel } from "@/modules/workspaces/activity/lib/activity-type-display";
import { shortDateTime } from "./attendee-detail-format";

/**
 * Minimal shape the mapper reads from an activity node. The real
 * `AttendeeActivityNode` (WorkspaceActivityRow fragment) is structurally
 * compatible — it carries these fields and more.
 */
export type ActivityHistorySource = {
  id: string;
  type: string;
  summary?: string | null;
  createdAt: string;
};

/**
 * Timeline dot tone for an activity type: green for approvals/issuance, indigo
 * for assignment/creation activity, neutral otherwise. Substring rules keep this
 * resilient to the `entity.action` naming without enumerating every type.
 */
export const historyDotForType = (type: string): HistoryEntry["dot"] => {
  if (/approve|issue|confirm|restore/.test(type)) return "green";
  if (/assign|request|add|create/.test(type)) return "indigo";
  return "neutral";
};

export const mapAttendeeActivityToHistory = (
  nodes: readonly ActivityHistorySource[],
  timeZone: string,
): HistoryEntry[] =>
  nodes.map((node) => {
    const text = node.summary?.trim() || activityTypeLabel(node.type);
    return {
      id: node.id,
      dot: historyDotForType(node.type),
      segments: [{ text }],
      when: shortDateTime(node.createdAt, timeZone),
    };
  });
