import { graphql } from "@/lib/graphql";

export const FileFieldsFragment = graphql(`
  fragment FileFields on File {
    id
    kind
    status
    name
    mimeType
    sizeBytes
    url
    createdAt
    updatedAt
    completedAt
    deletedAt
  }
`);
