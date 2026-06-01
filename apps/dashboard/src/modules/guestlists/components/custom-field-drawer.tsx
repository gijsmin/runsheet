import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { ArchiveIcon, RotateCcwIcon } from "lucide-react";
import { type ReactNode, useEffect, useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import type {
  CreateCustomFieldInput,
  CustomFieldRecord,
  UpdateCustomFieldInput,
} from "@/modules/guestlists/api/use-guestlists";
import { CustomFieldOptionsEditor } from "@/modules/guestlists/components/custom-field-options-editor";
import {
  applyFieldErrorsToForm,
  defaultValuePlaceholder,
  draftToCreateInput,
  draftToUpdateInput,
  emptyFieldDraft,
  type FieldDraft,
  fieldDraftResolver,
  fieldToDraft,
  fieldTypeLabel,
  mapFieldError,
} from "@/modules/guestlists/lib/custom-field-form";
import {
  type FieldType,
  hasUsableSelectOptions,
  type OptionDraft,
} from "@/modules/guestlists/lib/guestlist-form";

export type CustomFieldDrawerMode =
  | { kind: "closed" }
  | { kind: "create" }
  | { kind: "edit"; field: CustomFieldRecord };

type CustomFieldDrawerProps = {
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

const fieldTypes = [
  "TEXT",
  "LONG_TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DATE",
  "SELECT",
  "MULTI_SELECT",
  "CHECKBOX",
] as const satisfies readonly FieldType[];

/** Right-side drawer for adding or editing custom field definitions. */
export const CustomFieldDrawer = ({
  mode,
  canManage,
  onClose,
  onCreate,
  onUpdate,
  onArchive,
  onRestore,
}: CustomFieldDrawerProps) => {
  const t = useTranslation();
  const editingField = mode.kind === "edit" ? mode.field : null;
  const form = useForm<FieldDraft>({
    defaultValues: emptyFieldDraft(),
    resolver: fieldDraftResolver(t),
    mode: "onSubmit",
  });

  // Reset whenever the drawer opens (keyed on `mode.kind` so reopening in
  // create mode after a previous create clears the stale draft — `editingField`
  // alone stays null across closed→create and would skip the reset).
  useEffect(() => {
    if (mode.kind === "closed") return;
    form.reset(editingField ? fieldToDraft(editingField) : emptyFieldDraft());
  }, [mode.kind, editingField, form]);

  const title =
    mode.kind === "edit"
      ? t("guestlists.drawer.editTitle", { fieldName: mode.field.label })
      : t("guestlists.drawer.addTitle");
  const subtitle =
    mode.kind === "edit"
      ? t("guestlists.drawer.editDescription")
      : t("guestlists.drawer.addDescription");
  const draftType = form.watch("type");
  const draftOptions = form.watch("options");
  const isOptionType = draftType === "SELECT" || draftType === "MULTI_SELECT";
  const showDefaultValueField = isOptionType
    ? hasUsableSelectOptions(draftOptions)
    : true;
  const disabled = !canManage || form.formState.isSubmitting;
  const canArchive = canManage && editingField?.status === "ACTIVE";
  const canRestore = canManage && editingField?.status === "ARCHIVED";

  const onSubmit = async (values: FieldDraft) => {
    try {
      if (mode.kind === "edit") {
        await onUpdate(mode.field.id, draftToUpdateInput(values));
      } else {
        await onCreate(draftToCreateInput(values));
      }
      onClose();
    } catch (error) {
      applyFieldErrorsToForm(form, mapFieldError(error, t));
    }
  };

  return (
    <Sheet
      open={mode.kind !== "closed"}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full gap-0 overflow-hidden p-0 sm:max-w-xl">
        <SheetHeader className="border-border-1 border-b px-5 py-4">
          <SheetTitle className="text-sm font-semibold">{title}</SheetTitle>
          <SheetDescription className="text-xs text-text-3">
            {subtitle}
          </SheetDescription>
        </SheetHeader>

        <Form
          form={form}
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <DrawerSection title={t("guestlists.drawer.basicsTitle")}>
              <Controller
                control={form.control}
                name="label"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="custom-field-label">
                      {t("guestlists.fields.label")}
                      <span className="ml-1 text-destructive">*</span>
                    </FieldLabel>
                    <Input
                      {...field}
                      id="custom-field-label"
                      disabled={disabled}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                control={form.control}
                name="type"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="custom-field-type">
                      {t("guestlists.fields.type")}
                    </FieldLabel>
                    <select
                      id="custom-field-type"
                      value={field.value}
                      disabled={disabled || mode.kind === "edit"}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm disabled:cursor-not-allowed disabled:bg-muted disabled:text-text-3"
                      onChange={(event) => {
                        const nextType = event.currentTarget.value as FieldType;
                        field.onChange(nextType);
                        form.setValue("defaultValue", "");
                        form.setValue("options", []);
                      }}
                    >
                      {fieldTypes.map((type) => (
                        <option key={type} value={type}>
                          {fieldTypeLabel(type, t)}
                        </option>
                      ))}
                    </select>
                    {mode.kind === "edit" ? (
                      <FieldDescription>
                        {t("guestlists.drawer.typeLockedHelp")}
                      </FieldDescription>
                    ) : null}
                  </Field>
                )}
              />

              <Controller
                control={form.control}
                name="description"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="custom-field-description">
                      {t("guestlists.fields.description")}
                    </FieldLabel>
                    <Textarea
                      {...field}
                      id="custom-field-description"
                      rows={2}
                      disabled={disabled}
                      placeholder={t(
                        "guestlists.drawer.descriptionPlaceholder",
                      )}
                    />
                  </Field>
                )}
              />
            </DrawerSection>

            <DrawerSection title={t("guestlists.drawer.behaviorTitle")}>
              <div className="divide-y divide-border-1 rounded-xl border border-border bg-surface-2 px-3">
                <Controller
                  control={form.control}
                  name="required"
                  render={({ field }) => (
                    <SwitchRow
                      label={t("guestlists.fields.required")}
                      description={t("guestlists.drawer.requiredDescription")}
                      checked={field.value}
                      disabled={disabled}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
                <Controller
                  control={form.control}
                  name="pinned"
                  render={({ field }) => (
                    <SwitchRow
                      label={t("guestlists.fields.sticky")}
                      description={t("guestlists.drawer.pinnedDescription")}
                      checked={field.value}
                      disabled={disabled}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            </DrawerSection>

            {isOptionType ? (
              <DrawerSection title={t("guestlists.drawer.optionsTitle")}>
                <Controller
                  control={form.control}
                  name="options"
                  render={({ field, fieldState }) => (
                    <CustomFieldOptionsEditor
                      options={field.value}
                      disabled={disabled}
                      error={fieldState.error?.message}
                      onChange={field.onChange}
                    />
                  )}
                />
              </DrawerSection>
            ) : null}

            {showDefaultValueField ? (
              <DrawerSection title={t("guestlists.drawer.defaultsTitle")}>
                <Controller
                  control={form.control}
                  name="defaultValue"
                  render={({ field, fieldState }) => (
                    <DefaultValueEditor
                      type={draftType}
                      options={draftOptions}
                      value={field.value}
                      disabled={disabled}
                      invalid={fieldState.invalid}
                      placeholder={defaultValuePlaceholder(draftType, t)}
                      helpText={t("guestlists.drawer.defaultValueHelp")}
                      noneLabel={t("guestlists.drawer.defaultValueNone")}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </DrawerSection>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 border-border-1 border-t bg-surface-2 px-5 py-3 sm:flex-row sm:items-center">
            {editingField ? (
              <Button
                type="button"
                size="sm"
                variant={canArchive ? "destructive" : "outline"}
                className="w-full sm:w-auto"
                disabled={!canArchive && !canRestore}
                onClick={() => {
                  const action = canArchive
                    ? onArchive(editingField.id)
                    : onRestore(editingField.id);
                  void action.then(onClose).catch((error) => {
                    applyFieldErrorsToForm(form, mapFieldError(error, t));
                  });
                }}
              >
                {canArchive ? (
                  <ArchiveIcon data-icon="inline-start" aria-hidden="true" />
                ) : (
                  <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
                )}
                {canArchive
                  ? t("guestlists.actions.archiveField")
                  : t("guestlists.actions.restoreField")}
              </Button>
            ) : null}
            <div className="hidden flex-1 sm:block" />
            <div className="flex items-center justify-end gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={onClose}>
                {t("guestlists.actions.cancel")}
              </Button>
              <Button type="submit" size="sm" disabled={disabled}>
                {mode.kind === "edit"
                  ? t("guestlists.actions.saveField")
                  : t("guestlists.actions.addField")}
              </Button>
            </div>
          </div>
        </Form>
      </SheetContent>
    </Sheet>
  );
};

const DrawerSection = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="space-y-3">
    <h3 className="text-sm font-medium text-foreground">{title}</h3>
    {children}
  </section>
);

const SwitchRow = ({
  label,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}) => {
  const id = useId();
  return (
    <Field orientation="horizontal" className="py-2.5">
      <FieldContent>
        <FieldLabel htmlFor={id} className="text-sm font-medium">
          {label}
        </FieldLabel>
        <FieldDescription className="text-xs">{description}</FieldDescription>
      </FieldContent>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </Field>
  );
};

const DefaultValueEditor = ({
  type,
  options,
  value,
  disabled,
  invalid,
  placeholder,
  helpText,
  noneLabel,
  onChange,
  error,
}: {
  type: FieldType;
  options: readonly OptionDraft[];
  value: string;
  disabled: boolean;
  invalid: boolean;
  placeholder: string;
  helpText: string;
  noneLabel: string;
  onChange: (next: string) => void;
  error: string | undefined;
}) => {
  if (type === "SELECT") {
    const usableLabels = optionLabels(options);
    return (
      <Field data-invalid={invalid}>
        <Select
          value={value || "__none__"}
          disabled={disabled}
          onValueChange={(next) => {
            if (next === null) return;
            onChange(next === "__none__" ? "" : next);
          }}
        >
          <SelectTrigger id="custom-field-default-value" aria-invalid={invalid}>
            <SelectValue>{value || noneLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">{noneLabel}</SelectItem>
            {usableLabels.map((label) => (
              <SelectItem key={label} value={label}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {error ? (
          <p className="text-destructive text-xs">{error}</p>
        ) : (
          <FieldDescription>{helpText}</FieldDescription>
        )}
      </Field>
    );
  }

  if (type === "MULTI_SELECT") {
    const usableLabels = optionLabels(options);
    const selected = parseSelectedLabels(value);
    return (
      <Field data-invalid={invalid}>
        <div className="divide-y divide-border-1 rounded-md bg-surface-2 px-3">
          {usableLabels.map((label) => {
            const checked = selected.has(label);
            const id = `custom-field-default-${label}`;
            return (
              <label
                key={label}
                htmlFor={id}
                className="flex cursor-pointer items-center gap-3 py-2.5 text-sm"
              >
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={disabled}
                  onCheckedChange={(next) => {
                    const nextSet = new Set(selected);
                    if (next === true) nextSet.add(label);
                    else nextSet.delete(label);
                    onChange(
                      usableLabels
                        .filter((entry) => nextSet.has(entry))
                        .join(", "),
                    );
                  }}
                />
                <span className="truncate">{label}</span>
              </label>
            );
          })}
        </div>
        {error ? (
          <p className="text-destructive text-xs">{error}</p>
        ) : (
          <FieldDescription>{helpText}</FieldDescription>
        )}
      </Field>
    );
  }

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor="custom-field-default-value">
        {placeholder}
      </FieldLabel>
      <Input
        value={value}
        id="custom-field-default-value"
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error ? (
        <p className="text-destructive text-xs">{error}</p>
      ) : (
        <FieldDescription>{helpText}</FieldDescription>
      )}
    </Field>
  );
};

const optionLabels = (options: readonly OptionDraft[]): string[] => {
  const labels: string[] = [];
  for (const option of options) {
    const trimmed = option.label.trim();
    if (trimmed.length === 0) continue;
    if (labels.includes(trimmed)) continue;
    labels.push(trimmed);
  }
  return labels;
};

const parseSelectedLabels = (value: string): Set<string> => {
  if (!value) return new Set();
  return new Set(
    value
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0),
  );
};
