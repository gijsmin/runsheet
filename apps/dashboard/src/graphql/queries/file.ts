import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

/** Resolves a single file by id to its (signed, short-lived) download URL. Used
 *  to preview template images in the editor — content stores only the `fileId`. */
const FileQueryDocument = graphql(
  `
    query File($id: ID!) {
      file(id: $id) {
        ...FileFields
      }
    }
  `,
  [FileFieldsFragment],
);

export const FileQuery = graphql.persisted<typeof FileQueryDocument>(
  "File",
  FileQueryDocument,
);
