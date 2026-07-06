import { useCallback, useState } from "react";
import { useMutation } from "urql";
import { CompleteFileUploadMutation } from "@/graphql/mutations/complete-file-upload";
import { CreateFileUploadMutation } from "@/graphql/mutations/create-file-upload";
import { extractAppError } from "@/lib/app-error";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type CreateFileUploadInput = VariablesOf<
  typeof CreateFileUploadMutation
>["input"];

type UploadFileInput = Omit<
  CreateFileUploadInput,
  "name" | "contentType" | "sizeBytes"
> & {
  file: File;
  contentType?: string | undefined;
};

export const useFileUpload = () => {
  const [createResult, createMutation] = useMutation(CreateFileUploadMutation);
  const [completeResult, completeMutation] = useMutation(
    CompleteFileUploadMutation,
  );
  const [uploading, setUploading] = useState(false);

  const uploadFile = useCallback(
    async (input: UploadFileInput) => {
      const { file, contentType, ...createInput } = input;
      const created = await createMutation({
        input: {
          ...createInput,
          name: file.name,
          contentType: contentType ?? file.type,
          sizeBytes: file.size,
        },
      }).then(unwrapMutationPayload((data) => data?.createFileUpload));

      if (!created) return undefined;

      setUploading(true);
      const response = await fetch(created.uploadUrl, {
        method: created.method,
        headers: Object.fromEntries(
          created.headers.map((header) => [header.name, header.value]),
        ),
        body: file,
      }).finally(() => {
        setUploading(false);
      });
      if (!response.ok) {
        throw new Error("Upload failed");
      }

      return completeMutation({ fileId: created.file.id }).then(
        unwrapMutationPayload((data) => data?.completeFileUpload),
      );
    },
    [completeMutation, createMutation],
  );

  return {
    error: extractAppError(createResult.error ?? completeResult.error),
    fetching: createResult.fetching || uploading || completeResult.fetching,
    uploadFile,
  };
};
