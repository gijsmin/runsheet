import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const CompleteFileUploadMutation = graphql(
  `
    mutation CompleteFileUpload($fileId: ID!) {
      completeFileUpload(fileId: $fileId) {
        ...FileFields
      }
    }
  `,
  [FileFieldsFragment],
);
