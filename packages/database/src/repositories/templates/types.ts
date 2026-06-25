import type { TemplateStatus, TemplateType } from "../../enums";
import type { NewTemplate } from "../../schema";

export type CreateTemplateInput = Pick<
  NewTemplate,
  "workspaceId" | "eventId" | "type" | "name" | "content"
> &
  Partial<
    Pick<
      NewTemplate,
      "description" | "styleConfiguration" | "createdBy" | "updatedBy"
    >
  >;

export type UpdateTemplateInput = Partial<
  Pick<
    NewTemplate,
    | "type"
    | "name"
    | "description"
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
