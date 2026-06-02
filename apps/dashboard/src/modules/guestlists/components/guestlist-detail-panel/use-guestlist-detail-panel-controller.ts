import { useTranslation } from "@runsheet/i18n";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import type { GuestlistDetailPanelProps } from "@/modules/guestlists/components/guestlist-detail-panel/types";
import { resolveGuestlistDetailAccess } from "@/modules/guestlists/lib/guestlist-detail-access";
import {
  applyGuestlistErrorsToForm,
  draftFromGuestlist,
  draftToCreateInput,
  draftToUpdateInput,
  emptyGuestlistDraft,
  type GuestlistDraft,
  guestlistDraftResolver,
  mapGuestlistError,
} from "@/modules/guestlists/lib/guestlist-detail-form";
import {
  suggestGuestlistSlug,
  syncGuestlistCodePrefixFromName,
} from "@/modules/guestlists/lib/guestlist-form";

export const useGuestlistDetailPanelController = ({
  canArchive,
  canCreate,
  canRestore,
  canUpdate,
  eventArchived,
  mode,
  onArchive,
  onCancelCreate,
  onCreate,
  onDirtyChange,
  onRestore,
  onUpdate,
  viewOnly,
}: Pick<
  GuestlistDetailPanelProps,
  | "canArchive"
  | "canCreate"
  | "canRestore"
  | "canUpdate"
  | "eventArchived"
  | "mode"
  | "onArchive"
  | "onCancelCreate"
  | "onCreate"
  | "onDirtyChange"
  | "onRestore"
  | "onUpdate"
  | "viewOnly"
>) => {
  const t = useTranslation();
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [showArchivedFields, setShowArchivedFields] = useState(false);
  const [codePrefixEdited, setCodePrefixEdited] = useState(false);
  const guestlist = mode.kind === "edit" ? mode.guestlist : null;
  const initialDraft = useMemo(
    () =>
      guestlist !== null
        ? draftFromGuestlist(guestlist)
        : emptyGuestlistDraft(),
    [
      guestlist?.id,
      guestlist?.name,
      guestlist?.slug,
      guestlist?.codePrefix,
      guestlist?.description,
      guestlist?.color,
      guestlist?.status,
      guestlist?.updatedAt,
    ],
  );
  const form = useForm<GuestlistDraft>({
    defaultValues: initialDraft,
    resolver: guestlistDraftResolver(t),
    mode: "onSubmit",
  });
  const watchedName = form.watch("name");
  const watchedCodePrefix = form.watch("codePrefix");
  const watchedSlug = form.watch("slug");
  const dirty = form.formState.isDirty;
  const access = resolveGuestlistDetailAccess({
    modeKind: mode.kind,
    status: guestlist?.status ?? null,
    formSubmitting: form.formState.isSubmitting,
    eventArchived,
    viewOnly,
    canCreate,
    canUpdate,
    canArchive,
    canRestore,
  });
  const prefixChanged =
    mode.kind === "edit" && watchedCodePrefix !== initialDraft.codePrefix;
  const activeFieldCount =
    guestlist?.customFields.filter((field) => field.status === "ACTIVE")
      .length ?? 0;

  useEffect(() => {
    form.reset(initialDraft);
    setShowSlugEditor(false);
    setShowArchivedFields(false);
    setCodePrefixEdited(false);
  }, [initialDraft, form]);

  useEffect(() => {
    if (mode.kind !== "create") return;
    const current = form.getValues();
    const nextSlug = suggestGuestlistSlug(watchedName);
    const nextCodePrefix = syncGuestlistCodePrefixFromName({
      name: watchedName,
      currentCodePrefix: current.codePrefix,
      codePrefixEdited,
    });
    if (current.slug !== nextSlug) {
      form.setValue("slug", nextSlug, { shouldDirty: true });
    }
    if (current.codePrefix !== nextCodePrefix) {
      form.setValue("codePrefix", nextCodePrefix, { shouldDirty: true });
    }
  }, [watchedName, mode.kind, codePrefixEdited, form]);

  useEffect(() => {
    onDirtyChange(
      mode.kind === "empty" || mode.kind === "not-found" ? false : dirty,
    );
  }, [dirty, mode.kind, onDirtyChange]);

  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const reportActionError = () => {
    form.setError("root", {
      type: "server",
      message: t("guestlists.errors.unknown"),
    });
  };

  return {
    ...access,
    activeFieldCount,
    dirty,
    form,
    guestlist,
    prefixChanged,
    showArchivedFields,
    showSlugEditor,
    watchedCodePrefix,
    watchedName,
    watchedSlug,
    archiveSelected: () => {
      if (!guestlist) return;
      void onArchive(guestlist.id).catch(reportActionError);
    },
    cancelDetailsEdit: () => {
      if (mode.kind === "create") onCancelCreate();
      form.reset(initialDraft);
    },
    onCodePrefixEdited: () => setCodePrefixEdited(true),
    onSubmit: async (values: GuestlistDraft) => {
      try {
        if (mode.kind === "create") {
          await onCreate(draftToCreateInput(values));
        } else if (mode.kind === "edit" && dirty) {
          await onUpdate(mode.guestlist.id, draftToUpdateInput(values));
        }
      } catch (error) {
        applyGuestlistErrorsToForm(form, mapGuestlistError(error, t));
      }
    },
    restoreSelected: () => {
      if (!guestlist) return;
      void onRestore(guestlist.id).catch(reportActionError);
    },
    setShowArchivedFields,
    toggleSlugEditor: () => setShowSlugEditor((current) => !current),
  };
};
