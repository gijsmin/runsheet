import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { templateFieldResolvers } from "./fields";
import { archiveTemplateResolver } from "./mutations/archive-template";
import { createTemplateResolver } from "./mutations/create-template";
import { restoreTemplateResolver } from "./mutations/restore-template";
import { updateTemplateResolver } from "./mutations/update-template";
import { templateResolver } from "./queries/template";

type TemplateQueryKey = "template";

type TemplateMutationKey =
  | "createTemplate"
  | "updateTemplate"
  | "archiveTemplate"
  | "restoreTemplate";

type TemplateTypeKey = "Template";

export const templateQueryResolvers = {
  template: templateResolver,
} satisfies Pick<QueryResolvers, TemplateQueryKey>;

export const templateMutationResolvers = {
  createTemplate: createTemplateResolver,
  updateTemplate: updateTemplateResolver,
  archiveTemplate: archiveTemplateResolver,
  restoreTemplate: restoreTemplateResolver,
} satisfies Pick<MutationResolvers, TemplateMutationKey>;

export const templateTypeResolvers = {
  Template: templateFieldResolvers,
} satisfies Pick<Resolvers, TemplateTypeKey>;
