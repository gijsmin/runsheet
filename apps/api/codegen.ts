import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  overwrite: true,
  schema: "./schema/**/*.schema.graphql",
  generates: {
    "./generated/resolvers.ts": {
      plugins: ["typescript", "typescript-resolvers"],
      config: {
        contextType: "../src/core/graphql/context#GraphQLContext",
        enumsAsTypes: true,
        useTypeImports: true,
        scalars: {
          DateTime: "Date | string",
          JSON: "unknown",
        },
        mappers: {
          ActivityLogEntry:
            "../src/modules/activity/mapper#ActivityLogEntryParent",
          Attendee: "../src/modules/attendees/mapper#AttendeeParent",
          AttendeeConnection:
            "../src/modules/attendees/mapper#AttendeeConnectionParent",
          AttendeeCustomFieldValue:
            "../src/modules/attendees/mapper#AttendeeCustomFieldValueParent",
          AttendeeRemark:
            "../src/modules/attendees/mapper#AttendeeRemarkParent",
          RelatedAttendee:
            "../src/modules/attendees/mapper#RelatedAttendeeParent",
          AssignedItem: "../src/modules/attendees/mapper#AssignedItemParent",
          CheckIn: "../src/modules/attendees/mapper#CheckInParent",
          CheckInRosterConnection:
            "../src/modules/attendees/mapper#CheckInRosterConnectionParent",
          File: "../src/modules/files/mapper#FileParent",
          Workspace:
            "../src/modules/workspaces/workspace/mapper#WorkspaceParent",
          WorkspaceMember:
            "../src/modules/workspaces/members/mapper#WorkspaceMemberParent",
          WorkspaceMembership:
            "../src/modules/workspaces/memberships/mapper#WorkspaceMembershipParent",
          WorkspaceInvitation:
            "../src/modules/workspaces/invitations/mapper#WorkspaceInvitationParent",
          WorkspaceInvitationEventGrant:
            "../src/modules/workspaces/invitations/mapper#WorkspaceInvitationEventGrantParent",
          WorkspaceInvitationPreview:
            "../src/modules/invitations/mapper#WorkspaceInvitationPreviewParent",
          Role: "../src/modules/workspaces/roles/mapper#RoleParent",
          Event: "../src/modules/events/mapper#EventParent",
          EventMembership:
            "../src/modules/events/memberships/mapper#EventMembershipParent",
          Item: "../src/modules/items/mapper#ItemParent",
          ItemDateLimit: "../src/modules/items/fields#ItemDateLimitParent",
          Guestlist: "../src/modules/guestlists/mapper#GuestlistParent",
          CustomField:
            "../src/modules/guestlists/custom-fields/mapper#CustomFieldParent",
          Order: "../src/modules/orders/mapper#OrderParent",
          OrderContact: "../src/modules/orders/mapper#OrderContactParent",
          OrderItemAllocation:
            "../src/modules/orders/fields#OrderItemAllocationParent",
          OrderItemRequest:
            "../src/modules/orders/fields#OrderItemRequestParent",
          Partner: "../src/modules/partners/mapper#PartnerParent",
          PartnerContact:
            "../src/modules/partners/contacts/mapper#PartnerContactParent",
          Template: "../src/modules/templates/mapper#TemplateParent",
          TemplateAssignment:
            "../src/modules/templates/assignments/mapper#TemplateAssignmentParent",
          User: "../src/modules/users/mapper#UserParent",
        },
      },
    },
    "./generated/type-defs.ts": {
      plugins: [
        { add: { content: "export const typeDefs = /* GraphQL */ `" } },
        "schema-ast",
        { add: { content: "`;\n", placement: "append" } },
      ],
    },
    "./generated/schema.graphql": {
      plugins: ["schema-ast"],
    },
  },
};

export default config;
