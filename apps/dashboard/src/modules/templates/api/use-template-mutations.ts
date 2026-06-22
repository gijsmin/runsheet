import { useCallback, useState } from "react";
import { useMutation } from "urql";
import { ArchiveTemplateMutation } from "@/graphql/mutations/archive-template";
import { CreateTemplateMutation } from "@/graphql/mutations/create-template";
import { RestoreTemplateMutation } from "@/graphql/mutations/restore-template";
import { UpdateTemplateMutation } from "@/graphql/mutations/update-template";
import { EventTemplatesQuery } from "@/graphql/queries/event-templates";
import type { ResultOf, VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { urqlClient } from "@/lib/urql-client";
import type { EventTemplatesFilter } from "./use-event-templates-query";

export type TemplateRecord = NonNullable<
  ResultOf<typeof EventTemplatesQuery>["eventBySlug"]
>["templates"][number];

export type CreateTemplateInput = VariablesOf<
  typeof CreateTemplateMutation
>["input"];
export type UpdateTemplateInput = VariablesOf<
  typeof UpdateTemplateMutation
>["input"];

type UseTemplateMutationsArgs = {
  eventId: string;
  workspaceSlug: string;
  eventSlug: string;
  templatesFilter?: EventTemplatesFilter | undefined;
};

export const useTemplateMutations = ({
  eventId,
  workspaceSlug,
  eventSlug,
  templatesFilter,
}: UseTemplateMutationsArgs) => {
  const [, createTemplate] = useMutation(CreateTemplateMutation);
  const [, updateTemplate] = useMutation(UpdateTemplateMutation);
  const [, archiveTemplate] = useMutation(ArchiveTemplateMutation);
  const [, restoreTemplate] = useMutation(RestoreTemplateMutation);
  const [fetching, setFetching] = useState(false);

  const refreshEvent = useCallback(
    () =>
      urqlClient
        .query(
          EventTemplatesQuery,
          {
            workspaceSlug,
            eventSlug,
            ...(templatesFilter === undefined ? {} : { templatesFilter }),
          },
          { requestPolicy: "network-only" },
        )
        .toPromise(),
    [eventSlug, templatesFilter, workspaceSlug],
  );

  const withRefresh = useCallback(
    async <T>(operation: Promise<T>): Promise<T> => {
      setFetching(true);
      try {
        const value = await operation;
        await refreshEvent();
        return value;
      } finally {
        setFetching(false);
      }
    },
    [refreshEvent],
  );

  return {
    fetching,
    createTemplate: useCallback(
      (input: CreateTemplateInput) =>
        withRefresh(
          createTemplate({ eventId, input }).then(
            unwrapMutationPayload((data) => data?.createTemplate),
          ),
        ),
      [createTemplate, eventId, withRefresh],
    ),
    updateTemplate: useCallback(
      (templateId: string, input: UpdateTemplateInput) =>
        withRefresh(
          updateTemplate({ templateId, input }).then(
            unwrapMutationPayload((data) => data?.updateTemplate),
          ),
        ),
      [updateTemplate, withRefresh],
    ),
    archiveTemplate: useCallback(
      (templateId: string) =>
        withRefresh(
          archiveTemplate({ templateId }).then(
            unwrapMutationPayload((data) => data?.archiveTemplate),
          ),
        ),
      [archiveTemplate, withRefresh],
    ),
    restoreTemplate: useCallback(
      (templateId: string) =>
        withRefresh(
          restoreTemplate({ templateId }).then(
            unwrapMutationPayload((data) => data?.restoreTemplate),
          ),
        ),
      [restoreTemplate, withRefresh],
    ),
  };
};
