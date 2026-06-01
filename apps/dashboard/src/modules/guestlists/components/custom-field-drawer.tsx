import { useTranslation } from "@runsheet/i18n";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Form } from "@/components/form/form";
import { CustomFieldBasicsSection } from "@/modules/guestlists/components/custom-field-drawer/basics-section";
import { CustomFieldBehaviorSection } from "@/modules/guestlists/components/custom-field-drawer/behavior-section";
import { CustomFieldDefaultsSection } from "@/modules/guestlists/components/custom-field-drawer/defaults-section";
import { CustomFieldDrawerFooter } from "@/modules/guestlists/components/custom-field-drawer/footer";
import { CustomFieldOptionsSection } from "@/modules/guestlists/components/custom-field-drawer/options-section";
import type { CustomFieldDrawerProps } from "@/modules/guestlists/components/custom-field-drawer/types";
import {
  applyFieldErrorsToForm,
  draftToCreateInput,
  draftToUpdateInput,
  emptyFieldDraft,
  type FieldDraft,
  fieldDraftResolver,
  fieldToDraft,
  mapFieldError,
} from "@/modules/guestlists/lib/custom-field-form";
import { hasUsableSelectOptions } from "@/modules/guestlists/lib/guestlist-form";

export type { CustomFieldDrawerMode } from "@/modules/guestlists/components/custom-field-drawer/types";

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
  // create mode after a previous create clears the stale draft).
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

  const onArchiveRestore = () => {
    if (!editingField) return;
    const action = canArchive
      ? onArchive(editingField.id)
      : onRestore(editingField.id);
    void action.then(onClose).catch((error) => {
      applyFieldErrorsToForm(form, mapFieldError(error, t));
    });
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
            <CustomFieldBasicsSection
              form={form}
              disabled={disabled}
              typeLocked={mode.kind === "edit"}
            />
            <CustomFieldBehaviorSection form={form} disabled={disabled} />

            {isOptionType ? (
              <CustomFieldOptionsSection form={form} disabled={disabled} />
            ) : null}

            {showDefaultValueField ? (
              <CustomFieldDefaultsSection
                form={form}
                draftType={draftType}
                draftOptions={draftOptions}
                disabled={disabled}
              />
            ) : null}
          </div>

          <CustomFieldDrawerFooter
            editingField={editingField}
            canArchive={canArchive}
            canRestore={canRestore}
            disabled={disabled}
            modeKind={mode.kind}
            onClose={onClose}
            onArchiveRestore={onArchiveRestore}
          />
        </Form>
      </SheetContent>
    </Sheet>
  );
};
