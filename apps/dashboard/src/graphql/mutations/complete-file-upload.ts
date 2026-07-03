import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

const CompleteFileUploadMutationDocument = graphql(
  `
    mutation CompleteFileUpload($fileId: ID!) {
      completeFileUpload(fileId: $fileId) {
        ...FileFields
      }
    }
  `,
  [FileFieldsFragment],
);

export const CompleteFileUploadMutation = graphql.persisted<
  typeof CompleteFileUploadMutationDocument
>("CompleteFileUpload", CompleteFileUploadMutationDocument);
