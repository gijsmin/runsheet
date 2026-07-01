import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { EditorField } from "./editor-shell";

type DraftTextFieldProps<
  TDraft extends Record<TKey, string>,
  TKey extends string,
> = {
  draft: TDraft;
  field: TKey;
  label: string;
  placeholder: string;
  onChange: (draft: TDraft) => void;
  help?: string | undefined;
  required?: boolean | undefined;
};

export const DraftInputField = <
  TDraft extends Record<TKey, string>,
  TKey extends string,
>({
  draft,
  field,
  label,
  placeholder,
  onChange,
  help,
  required,
}: DraftTextFieldProps<TDraft, TKey>) => (
  <EditorField
    label={label}
    {...(help ? { help } : {})}
    {...(required ? { required } : {})}
  >
    <Input
      value={draft[field]}
      placeholder={placeholder}
      onChange={(event) =>
        onChange({ ...draft, [field]: event.currentTarget.value })
      }
    />
  </EditorField>
);

export const DraftTextareaField = <
  TDraft extends Record<TKey, string>,
  TKey extends string,
>({
  draft,
  field,
  label,
  placeholder,
  onChange,
  help,
  required,
}: DraftTextFieldProps<TDraft, TKey>) => (
  <EditorField
    label={label}
    {...(help ? { help } : {})}
    {...(required ? { required } : {})}
  >
    <Textarea
      value={draft[field]}
      placeholder={placeholder}
      className="min-h-24"
      onChange={(event) =>
        onChange({ ...draft, [field]: event.currentTarget.value })
      }
    />
  </EditorField>
);
