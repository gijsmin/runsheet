import type { TemplateStatus, TemplateType } from "../../enums";
import type { NewTemplate } from "../../schema";

export type CreateTemplateInput = Pick<
  NewTemplate,
  "workspaceId" | "eventId" | "type" | "name" | "content"
> &
  Partial<
    Pick<
      NewTemplate,
      | "description"
      | "subject"
      | "styleConfiguration"
      | "createdBy"
      | "updatedBy"
    >
  >;

export type UpdateTemplateInput = Partial<
  Pick<
    NewTemplate,
    | "type"
    | "name"
    | "description"
    | "subject"
    | "content"
    | "styleConfiguration"
    | "updatedBy"
  >
>;

export type ListTemplatesFilter = {
  type?: TemplateType;
  status?: TemplateStatus;
  includeDeleted?: boolean;
  includeArchived?: boolean;
};

export type TemplateReferenceCount = {
  templateId: string;
  count: number;
};
