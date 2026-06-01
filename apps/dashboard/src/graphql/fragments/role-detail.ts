import { RoleRowFragment } from "@/graphql/fragments/role-row";
import { graphql } from "@/lib/graphql";

/** Reuses role list fields for the role inspector detail query. */
export const RoleDetailFragment = graphql(
  `
    fragment RoleDetail on Role {
      ...RoleRow
    }
  `,
  [RoleRowFragment],
);
