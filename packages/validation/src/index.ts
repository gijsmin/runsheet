import { z } from "zod";
import {
  guestlistColorSchema,
  guestlistDescriptionSchema,
  guestlistNameSchema,
} from "./guestlists";
import {
  itemAppliesToModeInputSchema,
  itemAssignmentScopeInputSchema,
  itemCategoryInputSchema,
  itemColorSchema,
  itemDescriptionSchema,
  itemIconSchema,
  itemNameSchema,
  itemQuantityLimitModeInputSchema,
  itemQuantityLimitSchema,
  validateItemQuantityLimit,
} from "./items";

export {
  OPERATIONAL_EVENT_PERMISSION_KEYS,
  type OperationalEventPermissionKey,
  roleGrantsAllEvents,
} from "./operational-event-permissions";
export {
  isReservedEventSlug,
  isReservedWorkspaceSlug,
  RESERVED_EVENT_SLUGS,
  RESERVED_WORKSPACE_SLUGS,
} from "./reserved-slugs";

/** Canonical error codes shared by API responses and dashboard form handling. */
export const ERROR_CODES = [
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "INVALID_CREDENTIALS",
  "INVALID_INPUT",
  "INVALID_FILTER",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL_SERVER_ERROR",
  "INVALID_TIMEZONE",
  "EMAIL_ALREADY_IN_USE",
  "GOOGLE_IDENTITY_ALREADY_LINKED",
  "GOOGLE_EMAIL_MISMATCH",
  "GOOGLE_EMAIL_UNVERIFIED",
  "LAST_IDENTITY_PROTECTION",
  "LAST_OWNER_NO_PASSWORD",
  "SLUG_RESERVED",
  "SLUG_TAKEN",
  "INVITATION_NOT_FOUND",
  "INVITATION_REVOKED",
  "INVITATION_EXPIRED",
  "INVITATION_ALREADY_ACCEPTED",
  "INVITATION_EMAIL_MISMATCH",
  "FILE_NOT_UPLOADED",
  "FILE_ALREADY_DELETED",
  "FILE_STILL_LINKED",
  "FILE_UPLOAD_EXPIRED",
  "FILE_UPLOAD_FAILED",
  "WORKSPACE_DEACTIVATED",
  "WORKSPACE_ALREADY_DEACTIVATED",
  "WORKSPACE_NOT_DEACTIVATED",
  "BILLING_INVALID_TARGET_PLAN",
  "BILLING_SUBSCRIPTION_ALREADY_EXISTS",
  "BILLING_NO_CUSTOMER",
  "BILLING_NO_SUBSCRIPTION",
  "BILLING_STRIPE_CHECKOUT_FAILED",
  "BILLING_STRIPE_PORTAL_FAILED",
  "BILLING_STRIPE_UPDATE_FAILED",
  "PLAN_LIMIT_EXCEEDED",
  "FEATURE_NOT_AVAILABLE",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

const ERROR_CODE_SET: ReadonlySet<string> = new Set(ERROR_CODES);

/** Returns true when a value is one of the shared application error codes. */
export const isErrorCode = (value: unknown): value is ErrorCode =>
  typeof value === "string" && ERROR_CODE_SET.has(value);

export type CustomIssue = {
  code: "custom";
  input: unknown;
  path?: string[];
  message?: string;
  params: { code: ErrorCode } & Record<string, unknown>;
};

/** Builds a Zod custom issue that carries a shared application error code. */
export const customZodIssue = (
  errorCode: ErrorCode,
  path?: string[],
  params?: Record<string, unknown>,
): CustomIssue => ({
  code: "custom",
  input: undefined,
  path: path ?? [],
  params: { ...(params ?? {}), code: errorCode },
});

/** Returns true when a Zod issue-like value carries a shared custom error code. */
export const isCustomIssue = (issue: unknown): issue is CustomIssue => {
  if (typeof issue !== "object" || issue === null) return false;
  const candidate = issue as { code?: unknown; params?: unknown };
  if (candidate.code !== "custom") return false;
  if (typeof candidate.params !== "object" || candidate.params === null) {
    return false;
  }
  return isErrorCode((candidate.params as { code?: unknown }).code);
};

/** Extracts the shared application error code from a Zod custom issue. */
export const getCustomIssueCode = (issue: unknown): ErrorCode | undefined =>
  isCustomIssue(issue) ? issue.params.code : undefined;

export const idSchema = z.uuid();

export const emailSchema = z.string().trim().email().toLowerCase();

export const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "slug must be lowercase, hyphen-separated",
  );

export const paginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(20),
});

export type Pagination = z.infer<typeof paginationSchema>;

/** Cursor connection args for event lists. */
export const eventsConnectionArgsSchema = z
  .object({
    first: z.number().int().min(1).max(100).nullable().optional(),
    after: z.string().min(1).nullable().optional(),
  })
  .transform((value) => ({
    first: value.first ?? 25,
    after: value.after ?? null,
  }));

export type EventsConnectionArgs = z.infer<typeof eventsConnectionArgsSchema>;

/** Events connection filter input; status and scheduleState are mutually exclusive. */
export const eventsConnectionFilterSchema = z
  .object({
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).nullable().optional(),
    scheduleState: z
      .enum(["UPCOMING", "CURRENT", "PAST"])
      .nullable()
      .optional(),
    search: z.string().trim().max(120).nullable().optional(),
  })
  .nullable()
  .optional()
  .transform((value) => ({
    status: value?.status ?? undefined,
    scheduleState: value?.scheduleState ?? undefined,
    search: value?.search ? value.search : undefined,
  }))
  .refine((value) => !(value.status && value.scheduleState), {
    message: "At most one of status and scheduleState may be set",
  });

export type EventsConnectionFilter = z.infer<
  typeof eventsConnectionFilterSchema
>;

const passwordHasLetter = /[A-Za-z]/;
const passwordHasDigit = /\d/;

/** Shared new-password rule: 8..128 chars, at least one letter and digit, and not whitespace-only. */
export const newPasswordSchema = z
  .string()
  .min(8)
  .max(128)
  .refine((value) => value.trim().length > 0, {
    message: "Password cannot be empty",
  })
  .refine((value) => passwordHasLetter.test(value), {
    message: "Password must include a letter",
  })
  .refine((value) => passwordHasDigit.test(value), {
    message: "Password must include a digit",
  });

export const currentPasswordSchema = z.string().min(1);
export const loginPasswordSchema = currentPasswordSchema;

export const registerInputSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
  firstName: z.string().min(1).max(120).optional(),
  lastName: z.string().min(1).max(120).optional(),
});

export type RegisterInput = z.infer<typeof registerInputSchema>;

/** Supported interface languages. GraphQL convention uses uppercase enum values. */
export const userLanguageSchema = z.enum(["EN"]);
export type UserLanguageInput = z.infer<typeof userLanguageSchema>;

/**
 * User-facing name field: trimmed; max 120 chars after trim; whitespace-only
 * and empty string coerce to `null`. Used by `updateMeInputSchema`.
 */
const trimmedNullableUserName = z
  .string()
  .trim()
  .max(120)
  .transform((value) => (value.length === 0 ? null : value))
  .nullable();

/**
 * IANA timezone field: trimmed; max 64 chars after trim; whitespace-only
 * and empty string coerce to `null`. The resolver additionally validates
 * the value against `Intl.DateTimeFormat` to reject unknown IANA names.
 */
const trimmedNullableTimezone = z
  .string()
  .trim()
  .max(64)
  .transform((value) => (value.length === 0 ? null : value))
  .nullable();

/**
 * Input for `updateMe`: omitted field = leave unchanged; `null` (or
 * whitespace-only string) = clear; otherwise trimmed value is persisted.
 * `language` cannot be cleared (column is `NOT NULL` in the database).
 */
export const updateMeInputSchema = z.object({
  firstName: trimmedNullableUserName.optional(),
  lastName: trimmedNullableUserName.optional(),
  language: userLanguageSchema.optional(),
  timezone: trimmedNullableTimezone.optional(),
});

export type UpdateMeInput = z.infer<typeof updateMeInputSchema>;

export const loginInputSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const requestPasswordResetInputSchema = z.object({
  email: emailSchema,
});

export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetInputSchema
>;

const outwardActionTokenSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{24}$/);

export const resetPasswordInputSchema = z.object({
  token: outwardActionTokenSchema,
  newPassword: newPasswordSchema,
});

export type ResetPasswordInput = z.infer<typeof resetPasswordInputSchema>;

export const changePasswordInputSchema = z
  .object({
    currentPassword: currentPasswordSchema,
    newPassword: newPasswordSchema,
    signOutOtherSessions: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.currentPassword === value.newPassword) {
      ctx.addIssue({
        code: "custom",
        input: value.newPassword,
        path: ["newPassword"],
        message: "New password must differ from current password",
      });
    }
  });

export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;

// --- Workspace ---

const WORKSPACE_SLUG_MAX_LENGTH = 60;
const WORKSPACE_SLUG_FALLBACK = "workspace";

/** Trimmed workspace display name, 1..80 characters. */
export const workspaceNameSchema = z.string().trim().min(1).max(80);

/** Trimmed workspace slug, 1..60 lowercase alphanumeric segments separated by single hyphens. */
export const workspaceSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(WORKSPACE_SLUG_MAX_LENGTH)
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    "slug must be lowercase, hyphen-separated, no leading or trailing hyphen",
  );

/** Normalizes a workspace display name to a URL-safe slug base. */
export const toWorkspaceSlugBase = (value: string): string => {
  const stripped = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (stripped.length === 0) return WORKSPACE_SLUG_FALLBACK;
  return stripped.slice(0, WORKSPACE_SLUG_MAX_LENGTH);
};

/**
 * Input for `createWorkspace`. `name` is required. `slug` is optional; when
 * absent, the resolver derives it from `name`. The schema does not enforce the
 * reserved-slug rule — the resolver does that explicitly so it can emit a
 * stable `SLUG_RESERVED` extension code instead of collapsing into a generic
 * `INVALID_INPUT`.
 */
export const createWorkspaceInputSchema = z.object({
  name: workspaceNameSchema,
  slug: workspaceSlugSchema.optional(),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceInputSchema>;

/** Curated workspace locale values for MVP date and number formatting defaults. */
export const workspaceLocaleValues = ["en-US", "en-GB", "nl-NL"] as const;

/** Curated workspace locale schema for MVP date and number formatting defaults. */
export const workspaceLocaleSchema = z.enum(workspaceLocaleValues);

// Mirrored from @runsheet/database enums; validation keeps the portable GraphQL-facing schema.
export const workspaceStartOfWeekValues = ["sunday", "monday"] as const;

/** Workspace start-of-week preference values. */
export const workspaceStartOfWeekSchema = z.enum(workspaceStartOfWeekValues);

const workspaceStartOfWeekInputValues = ["SUNDAY", "MONDAY"] as const;

const workspaceStartOfWeekInputSchema = z
  .enum(workspaceStartOfWeekInputValues)
  .transform(
    (value): (typeof workspaceStartOfWeekValues)[number] =>
      value.toLowerCase() as (typeof workspaceStartOfWeekValues)[number],
  );

const UPDATE_WORKSPACE_FIELD_KEYS = [
  "name",
  "slug",
  "defaultTimezone",
  "defaultLocale",
  "startOfWeek",
] as const;

/** Input for `updateWorkspace`: at least one mutable field must be supplied. */
export const updateWorkspaceInputSchema = z
  .object({
    name: workspaceNameSchema.optional(),
    slug: workspaceSlugSchema.optional(),
    defaultTimezone: trimmedNullableTimezone.optional(),
    defaultLocale: workspaceLocaleSchema.nullable().optional(),
    startOfWeek: workspaceStartOfWeekInputSchema.nullable().optional(),
  })
  .refine(
    (value) =>
      UPDATE_WORKSPACE_FIELD_KEYS.some((key) => value[key] !== undefined),
    {
      message: "Provide at least one field to update",
    },
  );

export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceInputSchema>;

// --- Roles ---

/** GraphQL `RoleScope` enum literal. Resolver maps to lowercase DB scope. */
export const roleScopeSchema = z.enum(["WORKSPACE", "EVENT"]);

/** Trimmed role display name, 1..60 characters. */
export const roleNameSchema = z.string().trim().min(1).max(60);

/** Trimmed role description; null = clear, undefined = leave unchanged. */
export const roleDescriptionSchema = z.string().trim().max(500).nullable();

/** Array of permission keys; resolver delegates set-shape validation to `validatePermissionSet`. */
export const permissionKeyArraySchema = z.array(z.string().min(1));

/** Input for `createRole` within a workspace. */
export const createRoleInputSchema = z.object({
  scope: roleScopeSchema,
  name: roleNameSchema,
  description: roleDescriptionSchema.optional(),
  permissionKeys: permissionKeyArraySchema.optional(),
});

export type CreateRoleInput = z.infer<typeof createRoleInputSchema>;

/** Input for `updateRole`: at least one of name/description must be supplied. */
export const updateRoleInputSchema = z
  .object({
    name: roleNameSchema.optional(),
    description: roleDescriptionSchema.optional(),
  })
  .refine(
    (value) => value.name !== undefined || value.description !== undefined,
    { message: "Provide at least one field to update" },
  );

export type UpdateRoleInput = z.infer<typeof updateRoleInputSchema>;

/** Inline args for `updateRolePermissions`: full desired permission set. */
export const updateRolePermissionsArgsSchema = z.object({
  permissionKeys: permissionKeyArraySchema,
});

export type UpdateRolePermissionsArgs = z.infer<
  typeof updateRolePermissionsArgsSchema
>;

// --- Invitations ---

const inviteWorkspaceMemberEventGrantInputSchema = z.object({
  eventId: idSchema,
  roleId: idSchema,
});

/** Input for `inviteWorkspaceMember`: invitee email, target role id, and optional pending event grants. */
export const inviteWorkspaceMemberInputSchema = z.object({
  email: emailSchema,
  roleId: idSchema,
  eventGrants: z
    .array(inviteWorkspaceMemberEventGrantInputSchema)
    .max(100)
    .optional(),
});

export type InviteWorkspaceMemberInput = z.infer<
  typeof inviteWorkspaceMemberInputSchema
>;

/** Input for `acceptWorkspaceInvitation`: raw invitation token. */
export const acceptWorkspaceInvitationInputSchema = z.object({
  token: outwardActionTokenSchema,
});

export type AcceptWorkspaceInvitationInput = z.infer<
  typeof acceptWorkspaceInvitationInputSchema
>;

// --- Events ---

const EVENT_SLUG_MAX_LENGTH = 60;

/** Trimmed event display name, 1..120 characters. */
export const eventNameSchema = z.string().trim().min(1).max(120);

/** Optional explicit event slug; mirrors `workspaceSlugSchema` so a malformed slug is rejected as INVALID_INPUT at the boundary. */
export const eventSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(EVENT_SLUG_MAX_LENGTH)
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    "slug must be lowercase, hyphen-separated, no leading or trailing hyphen",
  );

/** Trimmed event description; null = clear, undefined = leave unchanged. */
export const eventDescriptionSchema = z.string().trim().max(2000).nullable();

/** Trimmed event location; null = clear, undefined = leave unchanged. */
export const eventLocationSchema = z.string().trim().max(255).nullable();

/** Syntactic IANA timezone string; runtime support is verified by an API-side helper. */
export const eventTimezoneSchema = z.string().trim().min(1);

/** Trimmed event-date label; null = clear, undefined = leave unchanged. */
export const eventDateNameSchema = z.string().trim().max(80).nullable();

const eventDateBoundarySchema = z
  .union([z.string(), z.number(), z.date()])
  .pipe(z.coerce.date());

const indexArraySchema = z.array(z.number().int().min(0)).max(250);

const duplicateIndexes = (values: readonly number[]): number[] => {
  const seen = new Set<number>();
  const duplicates: number[] = [];
  for (let index = 0; index < values.length; index++) {
    const value = values[index];
    if (value === undefined) continue;
    if (seen.has(value)) duplicates.push(index);
    seen.add(value);
  }
  return duplicates;
};

export const createEventSetupDateInputSchema = z
  .object({
    startsAt: eventDateBoundarySchema,
    endsAt: eventDateBoundarySchema,
    name: eventDateNameSchema.optional(),
    isShowDay: z.boolean(),
  })
  .refine((value) => value.endsAt.getTime() > value.startsAt.getTime(), {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  });

export type CreateEventSetupDateInput = z.infer<
  typeof createEventSetupDateInputSchema
>;

export const createEventSetupGuestlistInputSchema = z.object({
  name: guestlistNameSchema,
  description: guestlistDescriptionSchema.optional(),
  color: guestlistColorSchema.optional(),
});

export type CreateEventSetupGuestlistInput = z.infer<
  typeof createEventSetupGuestlistInputSchema
>;

export const createEventSetupItemInputSchema = z
  .object({
    name: itemNameSchema,
    description: itemDescriptionSchema.optional(),
    category: itemCategoryInputSchema,
    appliesToMode: itemAppliesToModeInputSchema,
    assignmentScope: itemAssignmentScopeInputSchema.optional(),
    quantityLimitMode: itemQuantityLimitModeInputSchema.optional(),
    quantityLimit: itemQuantityLimitSchema.optional(),
    color: itemColorSchema.optional(),
    icon: itemIconSchema.optional(),
    eventDateIndices: indexArraySchema.optional(),
    guestlistIndices: indexArraySchema.optional(),
  })
  .superRefine(validateItemQuantityLimit);

export type CreateEventSetupItemInput = z.infer<
  typeof createEventSetupItemInputSchema
>;

/** Input for `createEvent`: event basics plus the initial dates, guestlists, and optional items. */
export const createEventInputSchema = z
  .object({
    name: eventNameSchema,
    description: eventDescriptionSchema.optional(),
    location: eventLocationSchema.optional(),
    timezone: eventTimezoneSchema,
    slug: eventSlugSchema.optional(),
    dates: z.array(createEventSetupDateInputSchema).min(1),
    guestlists: z.array(createEventSetupGuestlistInputSchema).min(1),
    items: z.array(createEventSetupItemInputSchema).optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.dates.some((date) => date.isShowDay)) {
      ctx.addIssue({
        code: "custom",
        path: ["dates"],
        message: "At least one date must be a show day",
      });
    }

    for (
      let itemIndex = 0;
      itemIndex < (value.items ?? []).length;
      itemIndex++
    ) {
      const item = value.items?.[itemIndex];
      if (!item) continue;

      const eventDateIndices = item.eventDateIndices ?? [];
      const guestlistIndices = item.guestlistIndices ?? [];

      for (const duplicateIndex of duplicateIndexes(eventDateIndices)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "eventDateIndices", duplicateIndex],
          message: "Event date indices must be unique",
        });
      }

      for (const [index, eventDateIndex] of eventDateIndices.entries()) {
        if (eventDateIndex >= value.dates.length) {
          ctx.addIssue({
            code: "custom",
            path: ["items", itemIndex, "eventDateIndices", index],
            message: "Event date index is out of range",
          });
        }
      }

      if (
        item.appliesToMode === "specific_dates" &&
        eventDateIndices.length === 0
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "eventDateIndices"],
          message: "specific_dates requires at least one event date index",
        });
      }

      if (
        item.appliesToMode === "not_date_specific" &&
        eventDateIndices.length > 0
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "eventDateIndices"],
          message: "not_date_specific items cannot include event date indices",
        });
      }

      for (const duplicateIndex of duplicateIndexes(guestlistIndices)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", itemIndex, "guestlistIndices", duplicateIndex],
          message: "Guestlist indices must be unique",
        });
      }

      for (const [index, guestlistIndex] of guestlistIndices.entries()) {
        if (guestlistIndex >= value.guestlists.length) {
          ctx.addIssue({
            code: "custom",
            path: ["items", itemIndex, "guestlistIndices", index],
            message: "Guestlist index is out of range",
          });
        }
      }
    }
  });

export type CreateEventInput = z.infer<typeof createEventInputSchema>;

/** Input for `updateEvent`: at least one mutable field must be supplied. */
export const updateEventInputSchema = z
  .object({
    name: eventNameSchema.optional(),
    description: eventDescriptionSchema.optional(),
    location: eventLocationSchema.optional(),
    timezone: eventTimezoneSchema.optional(),
    slug: eventSlugSchema.optional(),
  })
  .refine((value) => Object.values(value).some((v) => v !== undefined), {
    message: "Provide at least one field to update",
  });

export type UpdateEventInput = z.infer<typeof updateEventInputSchema>;

/** Input for `createEventDate`: required half-open `[startsAt, endsAt)` window, optional label/show-day flag. */
export const createEventDateInputSchema = z
  .object({
    startsAt: eventDateBoundarySchema,
    endsAt: eventDateBoundarySchema,
    name: eventDateNameSchema.optional(),
    isShowDay: z.boolean().optional(),
  })
  .refine((value) => value.endsAt.getTime() > value.startsAt.getTime(), {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  });

export type CreateEventDateInput = z.infer<typeof createEventDateInputSchema>;

/**
 * Input for `updateEventDate`: at least one field must be supplied; window
 * validity is enforced resolver-side because either boundary may be omitted.
 */
export const updateEventDateInputSchema = z
  .object({
    startsAt: eventDateBoundarySchema.optional(),
    endsAt: eventDateBoundarySchema.optional(),
    name: eventDateNameSchema.optional(),
    isShowDay: z.boolean().optional(),
  })
  .refine((value) => Object.values(value).some((v) => v !== undefined), {
    message: "Provide at least one field to update",
  });

export type UpdateEventDateInput = z.infer<typeof updateEventDateInputSchema>;

/** Input for `grantEventMembership`: workspace membership, role, and event ids. */
export const grantEventMembershipInputSchema = z.object({
  workspaceMembershipId: idSchema,
  roleId: idSchema,
  eventId: idSchema,
});

export type GrantEventMembershipInput = z.infer<
  typeof grantEventMembershipInputSchema
>;

export {
  type AddAttendeeNoteInput,
  type AddRelatedAttendeeInput,
  type AssignItemInput,
  type AttendeeCustomFieldValueEntry,
  type AttendeeCustomFieldValueErrorCode,
  type AttendeeCustomFieldValueResult,
  type AttendeeRelationType,
  addAttendeeNoteInputSchema,
  addRelatedAttendeeInputSchema,
  assignItemInputSchema,
  attendeeNameSchema,
  attendeeNoteBodySchema,
  attendeeRelationTypeKeys,
  type CreateAttendeeInput,
  createAttendeeInputSchema,
  formatAttendeeDisplayId,
  type NormalizedAttendeeCustomFieldValue,
  normalizeAttendeeCustomFieldValue,
  type ParsedAttendeeDisplayId,
  parseAttendeeDisplayId,
  type SetAttendeeCustomFieldValuesInput,
  setAttendeeCustomFieldValuesInputSchema,
  type UpdateAttendeeInput,
  type UpdateAttendeeNoteInput,
  updateAttendeeInputSchema,
  updateAttendeeNoteInputSchema,
} from "./attendees";
export {
  type CreateCustomFieldInput,
  type CreateGuestlistInput,
  type CustomFieldDefinitionValidation,
  type CustomFieldOption,
  type CustomFieldOptionInput,
  type CustomFieldStatus,
  type CustomFieldType,
  createCustomFieldInputSchema,
  createGuestlistInputSchema,
  customFieldKeySchema,
  customFieldOptionValueSchema,
  customFieldStatusInputSchema,
  customFieldStatusValues,
  customFieldTypeInputSchema,
  customFieldTypeValues,
  GUESTLIST_CODE_PREFIX_LENGTH,
  type GuestlistStatus,
  generateCustomFieldKey,
  generateCustomFieldOptionValue,
  guestlistCodePrefixSchema,
  guestlistColorSchema,
  guestlistSlugCandidates,
  guestlistSlugSchema,
  guestlistStatusInputSchema,
  guestlistStatusValues,
  normalizeCustomFieldDefaultValue,
  normalizeCustomFieldOptions,
  normalizeGuestlistCodePrefix,
  normalizeGuestlistColor,
  type ReorderCustomFieldsInput,
  type ReorderGuestlistsInput,
  reorderCustomFieldsInputSchema,
  reorderGuestlistsInputSchema,
  toGuestlistCodePrefixBase,
  toGuestlistSlugBase,
  type UpdateCustomFieldInput,
  type UpdateGuestlistInput,
  updateCustomFieldInputSchema,
  updateGuestlistInputSchema,
  validateCustomFieldDefinition,
} from "./guestlists";
export {
  type CreateItemInput,
  createItemInputSchema,
  type ItemAppliesToMode,
  type ItemAssignmentScope,
  type ItemCategory,
  type ItemQuantityLimitMode,
  type ItemStatus,
  itemAppliesToModeInputSchema,
  itemAppliesToModeValues,
  itemAssignmentScopeInputSchema,
  itemAssignmentScopeValues,
  itemCategoryInputSchema,
  itemCategoryValues,
  itemColorSchema,
  itemDescriptionSchema,
  itemIconSchema,
  itemNameSchema,
  itemQuantityLimitModeInputSchema,
  itemQuantityLimitModeValues,
  itemQuantityLimitSchema,
  itemStatusInputSchema,
  itemStatusValues,
  normalizeItemColor,
  type PerDateLimitInput,
  perDateLimitInputSchema,
  type ReorderItemsInput,
  reorderItemsInputSchema,
  type UpdateItemInput,
  updateItemInputSchema,
} from "./items";
export {
  type CreatePartnerContactInput,
  type CreatePartnerInput,
  createPartnerContactInputSchema,
  createPartnerInputSchema,
  normalizePartnerEmailDomain,
  normalizePartnerPhone,
  normalizePartnerWebsite,
  type PartnerContactStatus,
  type PartnerStatus,
  type PartnerType,
  partnerContactEmailSchema,
  partnerContactFirstNameSchema,
  partnerContactLastNameSchema,
  partnerContactRoleSchema,
  partnerContactStatusValues,
  partnerEmailDomainSchema,
  partnerNameSchema,
  partnerNotesSchema,
  partnerPhoneSchema,
  partnerStatusInputSchema,
  partnerStatusValues,
  partnerTypeInputSchema,
  partnerTypeValues,
  partnerWebsiteSchema,
  type UpdatePartnerContactInput,
  type UpdatePartnerInput,
  updatePartnerContactInputSchema,
  updatePartnerInputSchema,
} from "./partners";

export { z };
