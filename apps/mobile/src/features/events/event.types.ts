export type LocalEvent = {
  id: string;
  workspaceId: string;
  slug: string;
  name: string;
  timezone: string;
  status: string;
  scheduleState: string | null;
  firstStartsAt: string | null;
  permissions: readonly string[];
  lastSyncAt: string | null;
};
