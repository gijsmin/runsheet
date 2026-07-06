import {
  extractTemplateMediaFileIds,
  type TemplateDocument,
} from "@runsheet/validation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useClient } from "urql";
import { FileQuery } from "@/graphql/queries/file";
import type { TemplateMediaPreview } from "../editor/core/editor-state";

/**
 * Resolves the media `fileId`s referenced in template content to short-lived
 * signed preview data for the editor canvas. Each file is fetched via the
 * `file(id)` query (content only ever stores the `fileId` — never a URL or
 * storage key); the returned resolver feeds the editor's image/file previews.
 * Re-queries only when the *set* of referenced file ids changes.
 */
export const useTemplateMediaFiles = (
  content: TemplateDocument,
): ((fileId: string) => TemplateMediaPreview | undefined) => {
  const client = useClient();
  const [files, setFiles] = useState<ReadonlyMap<string, TemplateMediaPreview>>(
    () => new Map(),
  );
  const fileIdsKey = useMemo(
    () => extractTemplateMediaFileIds(content).join(","),
    [content],
  );

  useEffect(() => {
    const ids = fileIdsKey ? fileIdsKey.split(",") : [];
    if (ids.length === 0) {
      setFiles(new Map());
      return;
    }
    let active = true;
    void Promise.all(
      ids.map(async (id) => {
        const result = await client.query(FileQuery, { id }).toPromise();
        const file = result.data?.file;
        return [
          id,
          file
            ? {
                id: file.id,
                name: file.name,
                mimeType: file.mimeType,
                sizeBytes: file.sizeBytes,
                url: file.url,
              }
            : null,
        ] as const;
      }),
    ).then((entries) => {
      if (!active) return;
      const next = new Map<string, TemplateMediaPreview>();
      for (const [id, file] of entries) {
        if (file) next.set(id, file);
      }
      setFiles(next);
    });
    return () => {
      active = false;
    };
  }, [fileIdsKey, client]);

  return useCallback((fileId: string) => files.get(fileId), [files]);
};

export const useTemplateImageUrls = (
  content: TemplateDocument,
): ((fileId: string) => string | undefined) => {
  const resolveMediaFile = useTemplateMediaFiles(content);
  return useCallback(
    (fileId: string) => resolveMediaFile(fileId)?.url ?? undefined,
    [resolveMediaFile],
  );
};
