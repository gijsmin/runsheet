import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

export const GuestlistFieldsFragment = graphql(
  `
    fragment GuestlistFields on Guestlist {
      id
      name
      slug
      codePrefix
      description
      color
      sortOrder
      status
      briefingTemplateId
      customFields(filter: { includeArchived: true }) {
        ...CustomFieldFields
      }
      createdAt
      updatedAt
    }
  `,
  [CustomFieldFieldsFragment],
);
