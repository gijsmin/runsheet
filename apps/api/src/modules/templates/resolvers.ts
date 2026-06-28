import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { templateAssignmentFieldResolvers } from "./assignments/fields";
import { clearTemplateAssignmentResolver } from "./assignments/mutations/clear-template-assignment";
import { setTemplateAssignmentResolver } from "./assignments/mutations/set-template-assignment";
import { templateAssignmentsResolver } from "./assignments/queries/template-assignments";
import { templateFieldResolvers } from "./fields";
import { archiveTemplateResolver } from "./mutations/archive-template";
import { createTemplateResolver } from "./mutations/create-template";
import { restoreTemplateResolver } from "./mutations/restore-template";
import { sendAttendeeTemplateEmailResolver } from "./mutations/send-attendee-template-email";
import { updateTemplateResolver } from "./mutations/update-template";
import { templateResolver } from "./queries/template";
import { templatePreviewResolver } from "./queries/template-preview";

type TemplateQueryKey = "template" | "templateAssignments" | "templatePreview";

type TemplateMutationKey =
  | "createTemplate"
  | "updateTemplate"
  | "archiveTemplate"
  | "restoreTemplate"
  | "sendAttendeeTemplateEmail"
  | "setTemplateAssignment"
  | "clearTemplateAssignment";

type TemplateTypeKey = "Template" | "TemplateAssignment";

export const templateQueryResolvers = {
  template: templateResolver,
  templateAssignments: templateAssignmentsResolver,
  templatePreview: templatePreviewResolver,
} satisfies Pick<QueryResolvers, TemplateQueryKey>;

export const templateMutationResolvers = {
  createTemplate: createTemplateResolver,
  updateTemplate: updateTemplateResolver,
  archiveTemplate: archiveTemplateResolver,
  restoreTemplate: restoreTemplateResolver,
  sendAttendeeTemplateEmail: sendAttendeeTemplateEmailResolver,
  setTemplateAssignment: setTemplateAssignmentResolver,
  clearTemplateAssignment: clearTemplateAssignmentResolver,
} satisfies Pick<MutationResolvers, TemplateMutationKey>;

export const templateTypeResolvers = {
  Template: templateFieldResolvers,
  TemplateAssignment: templateAssignmentFieldResolvers,
} satisfies Pick<Resolvers, TemplateTypeKey>;
