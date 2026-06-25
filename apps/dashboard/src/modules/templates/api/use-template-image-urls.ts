import {
  extractTemplateMediaFileIds,
  type TemplateDocument,
} from "@runsheet/validation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useClient } from "urql";
import { FileQuery } from "@/graphql/queries/file";

/**
 * Resolves the media `fileId`s referenced in template content to short-lived
 * signed preview URLs for the editor canvas. Each file is fetched via the
 * `file(id)` query (content only ever stores the `fileId` — never a URL or
 * storage key); the returned resolver feeds the editor's `resolveImageUrl`.
 * Re-queries only when the *set* of referenced file ids changes.
 */
export const useTemplateImageUrls = (
  content: TemplateDocument,
): ((fileId: string) => string | undefined) => {
  const client = useClient();
  const [urls, setUrls] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  );
  const fileIdsKey = useMemo(
    () => extractTemplateMediaFileIds(content).join(","),
    [content],
  );

  useEffect(() => {
    const ids = fileIdsKey ? fileIdsKey.split(",") : [];
    if (ids.length === 0) {
      setUrls(new Map());
      return;
    }
    let active = true;
    void Promise.all(
      ids.map(async (id) => {
        const result = await client.query(FileQuery, { id }).toPromise();
        return [id, result.data?.file?.url ?? null] as const;
      }),
    ).then((entries) => {
      if (!active) return;
      const next = new Map<string, string>();
      for (const [id, url] of entries) {
        if (typeof url === "string") next.set(id, url);
      }
      setUrls(next);
    });
    return () => {
      active = false;
    };
  }, [fileIdsKey, client]);

  return useCallback((fileId: string) => urls.get(fileId), [urls]);
};
