import type {
  CreateCustomFieldInput,
  CustomFieldRecord,
  UpdateCustomFieldInput,
} from "@/modules/guestlists/api/use-guestlists";

export type CustomFieldDrawerMode =
  | { kind: "closed" }
  | { kind: "create" }
  | { kind: "edit"; field: CustomFieldRecord };

export type CustomFieldDrawerProps = {
  mode: CustomFieldDrawerMode;
  canManage: boolean;
  onClose: () => void;
  onCreate: (input: CreateCustomFieldInput) => Promise<void>;
  onUpdate: (
    customFieldId: string,
    input: UpdateCustomFieldInput,
  ) => Promise<void>;
  onArchive: (customFieldId: string) => Promise<void>;
  onRestore: (customFieldId: string) => Promise<void>;
};
