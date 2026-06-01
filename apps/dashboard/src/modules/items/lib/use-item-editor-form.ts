import { useTranslation } from "@runsheet/i18n";
import { useEffect, useMemo } from "react";
import {
  type SubmitErrorHandler,
  type UseFormReturn,
  useForm,
} from "react-hook-form";
import type {
  CreateItemInput,
  UpdateItemInput,
} from "@/modules/items/api/use-item-mutations";
import type {
  ItemDetailMode,
  ItemDraft,
  ItemTab,
} from "@/modules/items/components/types";
import {
  applyItemErrorsToForm,
  getInvalidItemDraftTab,
  itemDraftResolver,
  mapItemError,
  validateItemDraft,
} from "@/modules/items/lib/item-detail-form";
import {
  draftFromItem,
  draftToCreateInput,
  draftToUpdateInput,
  emptyItemDraft,
} from "@/modules/items/lib/item-settings-model";

type UseItemEditorFormArgs = {
  mode: ItemDetailMode;
  onChangeTab: (tab: ItemTab) => void;
  onCreate: (input: CreateItemInput) => Promise<void>;
  onUpdate: (itemId: string, input: UpdateItemInput) => Promise<void>;
  onArchive: (itemId: string) => Promise<void>;
  onRestore: (itemId: string) => Promise<void>;
  onCancelCreate: () => void;
  onDirtyChange: (dirty: boolean) => void;
};

export type ItemEditorWatchedDraft = {
  name: string;
  description: string;
  category: ItemDraft["category"];
  color: string;
  icon: ItemDraft["icon"];
  appliesToMode: ItemDraft["appliesToMode"];
  assignmentScope: ItemDraft["assignmentScope"];
  quantityLimitMode: ItemDraft["quantityLimitMode"];
  quantityLimit: number | null;
};

export type ItemEditorForm = {
  form: UseFormReturn<ItemDraft>;
  watched: ItemEditorWatchedDraft;
  dirty: boolean;
  submitting: boolean;
  isEditableMode: boolean;
  onSubmit: (values: ItemDraft) => Promise<void>;
  onInvalidSubmit: SubmitErrorHandler<ItemDraft>;
  onCancel: () => void;
  archiveSelected: () => void;
  restoreSelected: () => void;
};

/**
 * Owns the item-editor form lifecycle: draft initialization, the resolver,
 * the form-reset effect, dirty-state propagation, and the create / update /
 * archive / restore async handlers. The panel renders against the returned
 * surface; visual composition stays in `ItemEditorPanel`.
 */
export const useItemEditorForm = ({
  mode,
  onChangeTab,
  onCreate,
  onUpdate,
  onArchive,
  onRestore,
  onCancelCreate,
  onDirtyChange,
}: UseItemEditorFormArgs): ItemEditorForm => {
  const t = useTranslation();
  const item = mode.kind === "edit" ? mode.item : null;
  const initialDraft = useMemo(
    () => (item ? draftFromItem(item) : emptyItemDraft()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      item?.id,
      item?.name,
      item?.description,
      item?.category,
      item?.appliesToMode,
      item?.assignmentScope,
      item?.quantityLimitMode,
      item?.quantityLimit,
      item?.color,
      item?.icon,
      item?.updatedAt,
    ],
  );
  const form = useForm<ItemDraft>({
    defaultValues: initialDraft,
    resolver: itemDraftResolver(t),
    mode: "onSubmit",
    shouldUnregister: false,
  });
  const values = form.watch();
  const watched: ItemEditorWatchedDraft = {
    name: values.name,
    description: values.description,
    category: values.category,
    color: values.color,
    icon: values.icon,
    appliesToMode: values.appliesToMode,
    assignmentScope: values.assignmentScope,
    quantityLimitMode: values.quantityLimitMode,
    quantityLimit: values.quantityLimit,
  };
  const dirty = form.formState.isDirty;
  const isEditableMode = mode.kind === "create" || mode.kind === "edit";

  useEffect(() => {
    form.reset(initialDraft);
  }, [initialDraft, form]);

  useEffect(() => {
    form.register("assignableToAttendees");
    form.register("assignableToOrders");
    form.register("dateScope");
    form.register("selectedDateIds");
    form.register("guestlistScope");
    form.register("selectedGuestlistIds");
    form.register("quantityLimitMode");
    form.register("quantityLimit");
    form.register("perDateLimits");
  }, [form]);

  useEffect(() => {
    onDirtyChange(isEditableMode && dirty);
  }, [dirty, isEditableMode, onDirtyChange]);

  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const onSubmit = async () => {
    if (!isEditableMode) return;
    const currentValues = form.getValues();
    const errors = validateItemDraft(currentValues, t);
    const rulesError =
      errors.availability ??
      errors.quantityLimit ??
      errors.perDateLimits ??
      errors.guestlists;
    if (rulesError) {
      form.setError("root", { type: "manual", message: rulesError });
      onChangeTab("rules");
      return;
    }
    try {
      if (mode.kind === "create") {
        await onCreate(draftToCreateInput(currentValues));
      } else if (mode.kind === "edit" && dirty) {
        await onUpdate(mode.item.id, draftToUpdateInput(currentValues));
        form.reset(currentValues);
      }
    } catch (error) {
      applyItemErrorsToForm(form, mapItemError(error, t));
    }
  };

  const onInvalidSubmit: SubmitErrorHandler<ItemDraft> = (errors) => {
    const tab = getInvalidItemDraftTab(errors);
    if (tab) onChangeTab(tab);
  };

  const onCancel = () => {
    if (mode.kind === "create") {
      onCancelCreate();
      return;
    }
    form.reset(initialDraft);
  };

  const archiveSelected = () => {
    if (!item) return;
    void onArchive(item.id).catch(() => {
      form.setError("root", {
        type: "server",
        message: t("items.errors.unknown"),
      });
    });
  };

  const restoreSelected = () => {
    if (!item) return;
    void onRestore(item.id).catch(() => {
      form.setError("root", {
        type: "server",
        message: t("items.errors.unknown"),
      });
    });
  };

  return {
    form,
    watched,
    dirty,
    submitting: form.formState.isSubmitting,
    isEditableMode,
    onSubmit,
    onInvalidSubmit,
    onCancel,
    archiveSelected,
    restoreSelected,
  };
};
