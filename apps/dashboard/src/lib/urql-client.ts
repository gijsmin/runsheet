// Canonical urql client for the dashboard.
//
// Auth model: HttpOnly access + refresh cookies, set by the API. The client
// never reads tokens. `credentials: "include"` carries them on every request.
// `authExchange` calls `POST /auth/refresh` on `UNAUTHENTICATED` and retries
// the failing operation. On refresh failure the API clears both cookies and
// the operation surfaces UNAUTHENTICATED to the caller.
//
// Logging rules (do not violate):
// - Never log the full operation response. GraphQL payloads may include signed
//   `File.url` values (once spec 0004 ships) that must never reach console,
//   network panels we filter ourselves, analytics, or `localStorage`.
//
import { authExchange } from "@urql/exchange-auth";
import type { Cache } from "@urql/exchange-graphcache";
import { cacheExchange } from "@urql/exchange-graphcache";
import { type Client, createClient, fetchExchange } from "urql";
import { hasAuthRecoveryGraphQLError } from "@/lib/app-error";
import {
  addCsrfHeaderToOperation,
  readCsrfCookieFromDocument,
} from "@/lib/csrf";
import { graphqlUrl, refreshUrl } from "@/lib/env";

/** Invalidates every cached variant of a top-level Query field so the next read
 * refetches with fresh data. Used by list-affecting mutations (invite, revoke,
 * remove) so graphcache evicts each `workspaceMembers(workspaceId: …)` or
 * `workspaceInvitations(workspaceId: …)` entry regardless of variables. */
const invalidateQueryField = (cache: Cache, fieldName: string): void => {
  cache
    .inspectFields("Query")
    .filter((field) => field.fieldName === fieldName)
    .forEach((field) => {
      cache.invalidate("Query", field.fieldName, field.arguments ?? undefined);
    });
};

const invalidateEntityFieldVariants = (
  cache: Cache,
  entityKey: string,
  fieldName: string,
): void => {
  cache
    .inspectFields(entityKey)
    .filter((field) => field.fieldName === fieldName)
    .forEach((field) => {
      cache.invalidate(
        entityKey,
        field.fieldName,
        field.arguments ?? undefined,
      );
    });
};

const invalidateWorkspaceActivity = (cache: Cache): void => {
  invalidateQueryField(cache, "workspaceActivity");
};

type RoleAssignmentFieldName =
  | "assignedMembers"
  | "assignedEventMemberships"
  | "assignedInvitations";

const invalidateRoleAssignmentSurface = (
  cache: Cache,
  roleId: string | null,
  assignmentFieldNames: readonly RoleAssignmentFieldName[],
): void => {
  if (!roleId) return;
  const roleKey = cache.keyOfEntity({ __typename: "Role", id: roleId });
  if (!roleKey) return;
  cache.invalidate(roleKey, "assignedMemberCount");
  assignmentFieldNames.forEach((assignmentFieldName) => {
    invalidateEntityFieldVariants(cache, roleKey, assignmentFieldName);
  });
};

const invalidateRoleQueries = (cache: Cache): void => {
  invalidateQueryField(cache, "role");
};

/**
 * Invalidates the attendee list surface for the event owning the attendee
 * returned by a mutation. The list hook accumulates rows in local state and
 * re-fetches via `network-only`, but the cached `Event.attendees(...)` field
 * carries server-computed `totalCount`/`groupCounts` that a single returned
 * `Attendee!` cannot patch — so every list-affecting attendee mutation evicts
 * each variant of that connection field, plus the `attendeeActivity` feed and
 * the `attendeeByDisplayNumber` lookup, regardless of variables. The returned
 * attendee entity itself is patched in place by graphcache normalization.
 */
const invalidateAttendeeSurface = (
  cache: Cache,
  result: unknown,
  mutationField: string,
): void => {
  const attendee = objectValue(objectValue(result)?.[mutationField]);
  const eventId = stringValue(objectValue(attendee?.event)?.id);
  if (eventId) {
    const eventKey = cache.keyOfEntity({ __typename: "Event", id: eventId });
    if (eventKey) invalidateEntityFieldVariants(cache, eventKey, "attendees");
  }
  invalidateQueryField(cache, "attendeeActivity");
  invalidateQueryField(cache, "attendeeByDisplayNumber");
};

const stringValue = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

const objectValue = (value: unknown): Record<string, unknown> | null =>
  isObjectRecord(value) ? value : null;

type AuthLostHandler = () => void;

let authLostHandler: AuthLostHandler | null = null;

const notifyAuthLost = (): void => {
  authLostHandler?.();
};

export const setAuthLostHandler = (
  handler: AuthLostHandler | null,
): (() => void) => {
  authLostHandler = handler;
  return () => {
    if (authLostHandler === handler) {
      authLostHandler = null;
    }
  };
};

export const createDashboardUrqlClient = (): Client =>
  createClient({
    url: graphqlUrl,
    // Cache-first is the app-wide default: automatic reads use cached results
    // and only hit the network on a cache miss. Manual refreshes and
    // post-mutation lifecycle refreshes opt into `network-only` at the callsite.
    requestPolicy: "cache-first",
    exchanges: [
      cacheExchange({
        keys: {
          ActivityConnection: () => null,
          ActivityEdge: () => null,
          AttendeeConnection: () => null,
          AttendeeEdge: () => null,
          AttendeeStatusCount: () => null,
          BillingPaymentMethod: () => null,
          BillingPortalPayload: () => null,
          CancelEmailChangePayload: () => null,
          CheckoutSessionPayload: () => null,
          ConfirmEmailChangePayload: () => null,
          CreateFileUploadPayload: () => null,
          DeactivateWorkspacePayload: () => null,
          EmailPreference: () => null,
          EventAccessSummary: () => null,
          EventMembershipConnection: () => null,
          EventMembershipEdge: () => null,
          EventsConnection: () => null,
          EventsEdge: () => null,
          File: () => null,
          InviteWorkspaceMemberPayload: () => null,
          InvoiceConnection: () => null,
          InvoiceEdge: () => null,
          PageInfo: () => null,
          Permission: () => null,
          Plan: (entity) => stringValue((entity as { key?: unknown }).key),
          PlanDowngradeOverrun: () => null,
          PlanDowngradeOverrunViolation: () => null,
          PlanFeatures: () => null,
          PlanLimits: () => null,
          RequestEmailChangePayload: () => null,
          RestoreWorkspacePayload: () => null,
          RevokeAllOtherSessionsPayload: () => null,
          RevokeSessionPayload: () => null,
          SuccessResponse: () => null,
          TransferWorkspaceOwnershipPayload: () => null,
          UploadHeader: () => null,
          VerifyEmailPayload: () => null,
          WorkspaceBilling: (entity) =>
            stringValue((entity as { workspaceId?: unknown }).workspaceId),
          WorkspaceBillingUsage: (entity) =>
            stringValue((entity as { workspaceId?: unknown }).workspaceId),
          WorkspaceInvitationConnection: () => null,
          WorkspaceInvitationEdge: () => null,
          WorkspaceInvitationEventGrant: () => null,
          WorkspaceMemberConnection: () => null,
          WorkspaceMemberEdge: () => null,
        },
        updates: {
          Mutation: {
            requestEmailChange(_result, _args, cache) {
              invalidateQueryField(cache, "me");
            },
            cancelEmailChange(_result, _args, cache) {
              invalidateQueryField(cache, "me");
            },
            updateWorkspace(_result, _args, cache) {
              invalidateWorkspaceActivity(cache);
            },
            deactivateWorkspace(_result, _args, cache) {
              invalidateQueryField(cache, "myWorkspaces");
              invalidateQueryField(cache, "workspaceBySlug");
              invalidateQueryField(cache, "restorableWorkspace");
              invalidateWorkspaceActivity(cache);
            },
            restoreWorkspace(_result, _args, cache) {
              invalidateQueryField(cache, "myWorkspaces");
              invalidateQueryField(cache, "workspaceBySlug");
              invalidateQueryField(cache, "restorableWorkspace");
              invalidateWorkspaceActivity(cache);
            },
            setWorkspaceLogo(_result, _args, cache) {
              invalidateWorkspaceActivity(cache);
            },
            inviteWorkspaceMember(_result, args, cache) {
              const input = objectValue(objectValue(args)?.input);
              const roleId = stringValue(input?.roleId);
              invalidateQueryField(cache, "workspaceInvitations");
              invalidateQueryField(cache, "workspaceBilling");
              invalidateQueryField(cache, "workspaceBillingUsage");
              invalidateQueryField(cache, "planDowngradeOverrun");
              invalidateRoleQueries(cache);
              invalidateRoleAssignmentSurface(cache, roleId, [
                "assignedInvitations",
              ]);
              invalidateWorkspaceActivity(cache);
            },
            revokeWorkspaceInvitation(result, _args, cache) {
              const invitation = objectValue(
                objectValue(result)?.revokeWorkspaceInvitation,
              );
              const roleId = stringValue(objectValue(invitation?.role)?.id);
              invalidateQueryField(cache, "workspaceInvitations");
              invalidateRoleQueries(cache);
              invalidateRoleAssignmentSurface(cache, roleId, [
                "assignedInvitations",
              ]);
              invalidateWorkspaceActivity(cache);
            },
            removeWorkspaceMember(result, _args, cache) {
              const member = objectValue(
                objectValue(result)?.removeWorkspaceMember,
              );
              const roleId = stringValue(objectValue(member?.role)?.id);
              invalidateQueryField(cache, "workspaceMembers");
              invalidateQueryField(cache, "workspaceBilling");
              invalidateQueryField(cache, "workspaceBillingUsage");
              invalidateQueryField(cache, "planDowngradeOverrun");
              invalidateRoleQueries(cache);
              invalidateRoleAssignmentSurface(cache, roleId, [
                "assignedMembers",
              ]);
              invalidateWorkspaceActivity(cache);
            },
            leaveWorkspace(_result, _args, cache) {
              invalidateQueryField(cache, "myWorkspaces");
              invalidateQueryField(cache, "workspaceMembers");
              invalidateQueryField(cache, "workspaceBilling");
              invalidateQueryField(cache, "workspaceBillingUsage");
              invalidateQueryField(cache, "planDowngradeOverrun");
              invalidateWorkspaceActivity(cache);
            },
            updateWorkspaceMemberRole(_result, args, cache) {
              const roleId = stringValue(objectValue(args)?.roleId);
              invalidateQueryField(cache, "roles");
              invalidateQueryField(cache, "workspaceMembers");
              invalidateRoleQueries(cache);
              invalidateRoleAssignmentSurface(cache, roleId, [
                "assignedMembers",
              ]);
              invalidateWorkspaceActivity(cache);
            },
            createRole(_result, _args, cache) {
              invalidateQueryField(cache, "roles");
              invalidateWorkspaceActivity(cache);
            },
            updateRole(_result, _args, cache) {
              invalidateQueryField(cache, "roles");
              invalidateWorkspaceActivity(cache);
            },
            updateRolePermissions(_result, _args, cache) {
              invalidateQueryField(cache, "roles");
              invalidateWorkspaceActivity(cache);
            },
            deleteRole(_result, _args, cache) {
              invalidateQueryField(cache, "roles");
              invalidateWorkspaceActivity(cache);
            },
            restoreRole(_result, _args, cache) {
              invalidateQueryField(cache, "roles");
              invalidateWorkspaceActivity(cache);
            },
            grantEventMembership(_result, args, cache) {
              const input = objectValue(objectValue(args)?.input);
              const roleId = stringValue(input?.roleId);
              invalidateQueryField(cache, "roles");
              invalidateQueryField(cache, "workspaceMembers");
              invalidateRoleAssignmentSurface(cache, roleId, [
                "assignedEventMemberships",
              ]);
              invalidateWorkspaceActivity(cache);
            },
            revokeEventMembership(_result, _args, cache) {
              invalidateQueryField(cache, "roles");
              invalidateQueryField(cache, "workspaceMembers");
              invalidateRoleQueries(cache);
              invalidateWorkspaceActivity(cache);
            },
            startWorkspaceCheckout(_result, _args, cache) {
              // The backend may create a Stripe customer lazily during checkout
              // session creation; refresh billing state when the user returns.
              invalidateQueryField(cache, "workspaceBilling");
            },
            changeWorkspaceSubscriptionPlan(_result, _args, cache) {
              invalidateQueryField(cache, "workspaceBilling");
              invalidateQueryField(cache, "workspaceBillingUsage");
              invalidateQueryField(cache, "workspaceBillingInvoices");
              invalidateQueryField(cache, "planDowngradeOverrun");
              invalidateWorkspaceActivity(cache);
            },
            openWorkspaceBillingPortal() {
              // Portal opens out-of-app; nothing to invalidate locally.
            },
            cancelWorkspaceSubscription(_result, _args, cache) {
              invalidateQueryField(cache, "workspaceBilling");
              invalidateQueryField(cache, "workspaceBillingUsage");
              invalidateQueryField(cache, "planDowngradeOverrun");
              invalidateWorkspaceActivity(cache);
            },
            reactivateWorkspaceSubscription(_result, _args, cache) {
              invalidateQueryField(cache, "workspaceBilling");
              invalidateQueryField(cache, "workspaceBillingUsage");
              invalidateQueryField(cache, "planDowngradeOverrun");
              invalidateWorkspaceActivity(cache);
            },
            createAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "createAttendee");
            },
            updateAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "updateAttendee");
            },
            approveAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "approveAttendee");
            },
            declineAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "declineAttendee");
            },
            changeAttendeeGuestlist(result, _args, cache) {
              invalidateAttendeeSurface(
                cache,
                result,
                "changeAttendeeGuestlist",
              );
            },
            deleteAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "deleteAttendee");
            },
            restoreAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "restoreAttendee");
            },
            setAttendeeCustomFieldValues(result, _args, cache) {
              invalidateAttendeeSurface(
                cache,
                result,
                "setAttendeeCustomFieldValues",
              );
            },
            addAttendeeNote(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "addAttendeeNote");
            },
            updateAttendeeNote(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "updateAttendeeNote");
            },
            deleteAttendeeNote(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "deleteAttendeeNote");
            },
            addRelatedAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "addRelatedAttendee");
            },
            removeRelatedAttendee(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "removeRelatedAttendee");
            },
            assignItem(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "assignItem");
            },
            removeAssignedItem(result, _args, cache) {
              invalidateAttendeeSurface(cache, result, "removeAssignedItem");
            },
          },
        },
      }),
      authExchange(async () => ({
        addAuthToOperation: (operation) =>
          addCsrfHeaderToOperation(operation, readCsrfCookieFromDocument()),
        willAuthError: () => false,
        didAuthError: hasAuthRecoveryGraphQLError,
        refreshAuth: async () => {
          try {
            const res = await fetch(refreshUrl, {
              method: "POST",
              credentials: "include",
            });
            if (!res.ok) notifyAuthLost();
          } catch {
            notifyAuthLost();
          }
        },
      })),
      fetchExchange,
    ],
    // POST every operation (queries + mutations). urql defaults to this; setting
    // it explicitly so a future change can't silently move queries to GET.
    preferGetMethod: false,
    fetchOptions: () => ({
      credentials: "include",
    }),
  });

/** Active urql client used by providers and route loader helpers. */
export let urqlClient = createDashboardUrqlClient();

export const resetUrqlClient = (): Client => {
  urqlClient = createDashboardUrqlClient();
  return urqlClient;
};
