import { graphql } from "@/lib/graphql";

export const CustomFieldFieldsFragment = graphql(`
  fragment CustomFieldFields on CustomField {
    id
    key
    label
    type
    required
    sticky
    sortOrder
    description
    options
    defaultValue
    status
    createdAt
    updatedAt
  }
`);
