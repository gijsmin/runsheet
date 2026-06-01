import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const CreateFileUploadMutation = graphql(
  `
    mutation CreateFileUpload($input: CreateFileUploadInput!) {
      createFileUpload(input: $input) {
        file {
          ...FileFields
        }
        uploadUrl
        method
        headers {
          name
          value
        }
        expiresAt
      }
    }
  `,
  [FileFieldsFragment],
);
