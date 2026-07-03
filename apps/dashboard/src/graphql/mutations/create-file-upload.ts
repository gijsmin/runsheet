import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

const CreateFileUploadMutationDocument = graphql(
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

export const CreateFileUploadMutation = graphql.persisted<
  typeof CreateFileUploadMutationDocument
>("CreateFileUpload", CreateFileUploadMutationDocument);
