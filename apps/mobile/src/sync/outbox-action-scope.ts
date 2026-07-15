export type OutboxActionScope = {
  accountId: string;
  workspaceId: string;
  eventId: string;
};

export const isCurrentOutboxScope = (
  scope: OutboxActionScope | null,
  current: OutboxActionScope | null,
): boolean =>
  scope !== null &&
  current !== null &&
  scope.accountId === current.accountId &&
  scope.workspaceId === current.workspaceId &&
  scope.eventId === current.eventId;
