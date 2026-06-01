import { graphql } from "@/lib/graphql";

export const PermissionFragment = graphql(`
  fragment PermissionFields on Permission {
    key
    label
    description
    category
  }
`);
