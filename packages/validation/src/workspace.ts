import { z } from "zod";
import { emailSchema, idSchema } from "./primitives";
import {
  outwardActionTokenSchema,
  trimmedNullableTimezoneSchema,
} from "./shared-fields";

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
 * reserved-slug rule; the resolver does that explicitly so it can emit a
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
    defaultTimezone: trimmedNullableTimezoneSchema.optional(),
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

/** Trimmed free-text member title / team, max 80 characters. */
export const workspaceMemberTitleSchema = z.string().trim().max(80);

/**
 * Input for `updateWorkspaceMember`. `title` is the only mutable field: a string
 * sets it, `null` clears it, `undefined` leaves it unchanged. At least one field
 * must be supplied.
 */
export const updateWorkspaceMemberInputSchema = z
  .object({
    title: workspaceMemberTitleSchema.nullable().optional(),
  })
  .refine((value) => value.title !== undefined, {
    message: "Provide at least one field to update",
  });

export type UpdateWorkspaceMemberInput = z.infer<
  typeof updateWorkspaceMemberInputSchema
>;

/** Input for `acceptWorkspaceInvitation`: raw invitation token. */
export const acceptWorkspaceInvitationInputSchema = z.object({
  token: outwardActionTokenSchema,
});

export type AcceptWorkspaceInvitationInput = z.infer<
  typeof acceptWorkspaceInvitationInputSchema
>;
