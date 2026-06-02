import type {
  ActivityDetailItem,
  ActivityFormatContext,
  ActivityRowForDisplay,
  FormattedActivityRow,
} from "@/modules/workspaces/activity/lib/activity-model";

export type ActivityTitle = FormattedActivityRow["title"];
export type ActivityTone = FormattedActivityRow["tone"];
export type ActivityFormatterResult = {
  title: ActivityTitle;
  tone?: ActivityTone | undefined;
} | null;

export type ActivityLookupMaps = {
  actors: Map<string, string>;
  invitations: Map<
    string,
    NonNullable<ActivityFormatContext["invitations"]>[number]
  >;
  members: Map<string, string>;
  roles: Map<string, string>;
};

export type ActivityFormatParts = {
  row: ActivityRowForDisplay;
  metadata: Record<string, unknown>;
  details: ActivityDetailItem[];
  lookups: ActivityLookupMaps;
  roleName: (id: unknown) => string | null;
  memberName: (id: unknown) => string | null;
  invitation: NonNullable<ActivityFormatContext["invitations"]>[number] | null;
  actorLabel: string | null;
  baseSubject: string | null;
};
