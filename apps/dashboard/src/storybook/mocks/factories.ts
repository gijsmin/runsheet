import type { EventsIndexEvent } from "@/modules/events/api/use-events-index-query";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import type { WorkspaceBillingRecord } from "@/modules/workspaces/billing/api/use-workspace-billing";
import type { WorkspaceBillingUsageRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import type { WorkspaceMemberDetail } from "@/modules/workspaces/members/api/use-workspace-members";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import {
  STORYBOOK_EVENT_PERMISSIONS,
  STORYBOOK_WORKSPACE_PERMISSIONS,
} from "@/storybook/mocks/data";
import type {
  MockEvent,
  MockUser,
  MockWorkspace,
  MockWorkspaceMembership,
} from "@/storybook/types";

type MockMembershipWorkspace = MockWorkspaceMembership["workspace"];
type MockWorkspaceRole = NonNullable<MockWorkspace["role"]>;

const now = "2026-05-25T10:00:00.000Z";

export const createMockUser = (
  overrides: Partial<MockUser> = {},
): MockUser => ({
  id: "usr_demo_admin",
  email: "admin@example.com",
  firstName: "Admin",
  lastName: "User",
  language: "EN",
  timezone: "Europe/Amsterdam",
  emailVerifiedAt: "2026-01-01T09:00:00.000Z",
  googleIdentity: null,
  avatar: null,
  pendingEmailChange: null,
  ...overrides,
});

export const createMockWorkspaceRole = (
  overrides: Partial<MockWorkspaceRole> = {},
): MockWorkspaceRole => ({
  id: "role_owner",
  name: "Owner",
  scope: "WORKSPACE",
  isSystem: true,
  key: "owner",
  ...overrides,
});

export const createMockWorkspace = (
  overrides: Partial<MockWorkspace> = {},
): MockWorkspace => ({
  id: "ws_demo",
  name: "Northstar Events",
  slug: "demo",
  defaultTimezone: "Europe/Amsterdam",
  deactivatedAt: null,
  deactivatedBy: null,
  role: createMockWorkspaceRole(),
  permissions: [...STORYBOOK_WORKSPACE_PERMISSIONS],
  logo: null,
  ...overrides,
});

export const createMockMembershipWorkspace = (
  workspace: MockWorkspace = createMockWorkspace(),
  overrides: Partial<MockMembershipWorkspace> = {},
): MockMembershipWorkspace => ({
  id: workspace.id,
  name: workspace.name,
  slug: workspace.slug,
  deactivatedAt: workspace.deactivatedAt,
  logo: workspace.logo,
  ...overrides,
});

export const createMockWorkspaceMembership = (
  overrides: Partial<MockWorkspaceMembership> = {},
): MockWorkspaceMembership => ({
  id: "membership_demo",
  status: "ACTIVE",
  joinedAt: "2025-12-01T10:00:00.000Z",
  workspace: createMockMembershipWorkspace(),
  role: createMockWorkspaceRole(),
  ...overrides,
});

export const createMockEvent = (
  overrides: Partial<MockEvent> = {},
): MockEvent => ({
  id: "evt_spring_gala",
  slug: "spring-gala",
  name: "Spring Gala 2026",
  status: "ACTIVE",
  scheduleState: "UPCOMING",
  timezone: "Europe/Amsterdam",
  description: "A multi-day fundraising gala with guestlist operations.",
  location: "Amsterdam, Netherlands",
  permissions: [...STORYBOOK_EVENT_PERMISSIONS],
  dates: [
    {
      id: "date_rehearsal",
      startsAt: "2026-06-12T16:00:00.000Z",
      endsAt: "2026-06-12T20:00:00.000Z",
      name: "Rehearsal",
      isShowDay: false,
    },
    {
      id: "date_show",
      startsAt: "2026-06-13T17:00:00.000Z",
      endsAt: "2026-06-13T23:00:00.000Z",
      name: "Show day",
      isShowDay: true,
    },
  ],
  image: null,
  ...overrides,
});

export const createMockEventsIndexEvent = (
  overrides: Partial<EventsIndexEvent> = {},
): EventsIndexEvent => ({
  ...createMockEvent(),
  attendeeCount: 24,
  updatedAt: now,
  ...overrides,
});

export const createMockGuestlist = (
  overrides: Partial<GuestlistRecord> = {},
): GuestlistRecord => ({
  id: "guestlist_vip",
  name: "VIP Guests",
  slug: "vip-guests",
  codePrefix: "VIP",
  description: "Sponsors, speakers, and executive hosts.",
  color: "#5E6AD2",
  sortOrder: 0,
  status: "ACTIVE",
  customFields: [
    {
      id: "field_company",
      key: "company",
      label: "Company",
      type: "TEXT",
      required: true,
      sticky: true,
      portalEditable: false,
      sortOrder: 0,
      description: "Company or sponsor organization.",
      options: null,
      defaultValue: null,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    },
  ],
  createdAt: now,
  updatedAt: now,
  ...overrides,
});

export const createMockWorkspaceBilling = (
  overrides: Partial<WorkspaceBillingRecord> = {},
): WorkspaceBillingRecord => ({
  workspaceId: "ws_demo",
  planKey: "PRO",
  billingInterval: "MONTHLY",
  subscriptionStatus: "ACTIVE",
  currentPeriodEnd: "2026-06-25T10:00:00.000Z",
  cancelAtPeriodEnd: false,
  overLimit: false,
  lastSyncedAt: now,
  pendingPlanKey: null,
  pendingInterval: null,
  pendingEffectiveAt: null,
  billingEmail: "billing@example.com",
  nextPaymentAttemptAt: null,
  defaultPaymentMethod: {
    brand: "visa",
    last4: "4242",
    expMonth: 12,
    expYear: 2030,
  },
  ...overrides,
});

export const createMockWorkspaceBillingUsage = (
  overrides: Partial<WorkspaceBillingUsageRecord> = {},
): WorkspaceBillingUsageRecord => ({
  workspaceId: "ws_demo",
  usagePeriodStart: "2026-05-01T00:00:00.000Z",
  largestEventName: "Spring Gala 2026",
  activeEventsUsed: 2,
  activeEventsLimit: 5,
  largestEventAttendeesUsed: 240,
  attendeesPerEventLimit: 1_000,
  largestEventGuestlistsUsed: 2,
  guestlistsPerEventLimit: 10,
  largestEventPartnerOrdersUsed: 0,
  partnerOrdersPerEventLimit: 100,
  workspaceUsersUsed: 6,
  workspaceUsersLimit: 25,
  ...overrides,
});

type MockRoleDetail = NonNullable<ReturnType<typeof useRoleDetail>["role"]>;

type MockWorkspaceMemberOverrides = {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  roleId?: string;
  roleName?: string;
  roleKey?: string;
  roleScope?: "WORKSPACE" | "EVENT";
  status?: "ACTIVE" | "REMOVED";
  joinedAt?: string;
  avatarUrl?: string | null;
  allEvents?: boolean;
  specificEventCount?: number;
  eventMemberships?: ReadonlyArray<{
    id: string;
    event: {
      id: string;
      name: string;
      slug?: string;
      dates?: ReadonlyArray<{ startsAt: string }>;
      permissions?: readonly string[];
    };
    role: { id: string; name: string; key?: string | null };
  }>;
};

export const createMockWorkspaceMember = (
  overrides: MockWorkspaceMemberOverrides = {},
): WorkspaceMemberDetail => {
  const {
    id = "membership_member",
    firstName = "Alex",
    lastName = "Riley",
    email = "alex.riley@example.com",
    roleId = "role_admin",
    roleName = "Admin",
    roleKey = "admin",
    roleScope = "WORKSPACE",
    status = "ACTIVE",
    joinedAt = "2026-01-15T09:00:00.000Z",
    avatarUrl = null,
    allEvents = true,
    specificEventCount = 0,
    eventMemberships = [],
  } = overrides;
  return {
    id,
    status,
    joinedAt,
    removedAt: null,
    createdAt: joinedAt,
    updatedAt: joinedAt,
    user: {
      id: `user_${id}`,
      email,
      firstName,
      lastName,
      language: "EN",
      timezone: "Europe/Amsterdam",
      emailVerifiedAt: "2026-01-01T09:00:00.000Z",
      googleIdentity: null,
      avatar: avatarUrl ? { url: avatarUrl } : null,
    },
    role: {
      id: roleId,
      name: roleName,
      key: roleKey,
      scope: roleScope,
      isSystem: roleKey === "owner" || roleKey === "admin",
      permissions: [],
    },
    invitedBy: null,
    eventAccessSummary: {
      allEvents,
      specificEventCount,
    },
    eventMemberships,
  } as unknown as WorkspaceMemberDetail;
};

type MockRoleDetailOverrides = {
  id?: string;
  name?: string;
  description?: string | null;
  scope?: "WORKSPACE" | "EVENT";
  isSystem?: boolean;
  isDeleted?: boolean;
  assignedMemberCount?: number;
  updatedAt?: string;
  permissionKeys?: readonly string[];
};

export const createMockRoleDetail = (
  overrides: MockRoleDetailOverrides = {},
): MockRoleDetail => {
  const {
    id = "role_admin",
    name = "Admin",
    description = "Can manage workspace settings and invite members.",
    scope = "WORKSPACE",
    isSystem = false,
    isDeleted = false,
    assignedMemberCount = 3,
    updatedAt = "2026-04-01T10:00:00.000Z",
    permissionKeys = [
      "workspace.view",
      "workspace.update",
      "workspace.members.view",
      "workspace.members.invite",
    ],
  } = overrides;
  return {
    id,
    name,
    description,
    scope,
    isSystem,
    isDeleted,
    assignedMemberCount,
    updatedAt,
    createdAt: "2026-01-01T10:00:00.000Z",
    permissions: permissionKeys.map((key) => ({ key })),
  } as unknown as MockRoleDetail;
};

export const createMockPlan = (
  overrides: Partial<PlanCatalogEntry> = {},
): PlanCatalogEntry => ({
  key: "PRO",
  displayName: "Pro",
  monthlyPriceCents: 9900,
  yearlyMonthlyPriceCents: 7900,
  currency: "eur",
  limits: {
    activeEvents: 5,
    attendeesPerEvent: 1_000,
    guestlistsPerEvent: 10,
    partnerOrdersPerEvent: 100,
    workspaceUsers: 25,
  },
  features: {
    customFields: true,
  },
  ...overrides,
});
