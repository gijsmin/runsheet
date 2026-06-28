import { graphql } from "@/lib/graphql";

export const TemplateFieldsFragment = graphql(`
  fragment TemplateFields on Template {
    id
    type
    name
    description
    subject
    content
    styleConfiguration
    status
    referencedByCount
    createdAt
    updatedAt
  }
`);
