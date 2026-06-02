import {
  changedFieldDetails,
  fieldTransitionDetails,
  readChangedFields,
  readChangedFlagMarkers,
} from "@/modules/workspaces/activity/lib/activity-format/metadata";
import type {
  ActivityFormatParts,
  ActivityFormatterResult,
} from "@/modules/workspaces/activity/lib/activity-format/types";

export const formatPartnerActivity = ({
  row,
  metadata,
  details,
  baseSubject,
}: ActivityFormatParts): ActivityFormatterResult => {
  switch (row.type) {
    case "partner.created":
      return {
        title: { prefix: "created partner", subject: baseSubject },
        tone: "green",
      };
    case "partner.updated":
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      details.push(...changedFieldDetails(readChangedFlagMarkers(metadata)));
      return { title: { prefix: "updated partner", subject: baseSubject } };
    case "partner.archived":
      return {
        title: { prefix: "archived partner", subject: baseSubject },
        tone: "gray",
      };
    case "partner.restored":
      return {
        title: { prefix: "restored partner", subject: baseSubject },
        tone: "green",
      };
    case "partner_contact.created":
      return {
        title: { prefix: "added contact for", subject: baseSubject },
        tone: "green",
      };
    case "partner_contact.updated":
      details.push(...fieldTransitionDetails(readChangedFields(metadata)));
      details.push(...changedFieldDetails(readChangedFlagMarkers(metadata)));
      return {
        title: { prefix: "updated contact for", subject: baseSubject },
      };
    case "partner_contact.archived":
      return {
        title: { prefix: "archived contact for", subject: baseSubject },
        tone: "gray",
      };
    default:
      return null;
  }
};
