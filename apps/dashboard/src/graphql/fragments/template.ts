import { graphql } from "@/lib/graphql";

export const TemplateFieldsFragment = graphql(`
  fragment TemplateFields on Template {
    id
    type
    name
    description
    content
    styleConfiguration
    status
    referencedByCount
    createdAt
    updatedAt
  }
`);
