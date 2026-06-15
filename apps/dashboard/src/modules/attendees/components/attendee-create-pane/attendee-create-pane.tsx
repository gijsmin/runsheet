import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { toast } from "sonner";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { coerceAppError } from "@/lib/app-error";
import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { CreateAttendeeInput } from "@/modules/attendees/api/use-attendee-mutations";
import type { CreateAttendeeRemarkInput } from "@/modules/attendees/api/use-attendee-remark-mutations";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import { CreatePaneDatesSection } from "@/modules/attendees/components/attendee-create-pane/create-pane-dates-section";
import { CreatePaneFieldsSection } from "@/modules/attendees/components/attendee-create-pane/create-pane-fields-section";
import { CreatePaneFooter } from "@/modules/attendees/components/attendee-create-pane/create-pane-footer";
import { CreatePaneHeader } from "@/modules/attendees/components/attendee-create-pane/create-pane-header";
import { CreatePaneIdentitySection } from "@/modules/attendees/components/attendee-create-pane/create-pane-identity-section";
import { CreatePaneItemsSection } from "@/modules/attendees/components/attendee-create-pane/create-pane-items-section";
import { CreatePaneNoteSection } from "@/modules/attendees/components/attendee-create-pane/create-pane-note-section";
import { CreatePaneRelatedSection } from "@/modules/attendees/components/attendee-create-pane/create-pane-related-section";
import {
  hasMeaningfulCreateInput,
  noteToRemarkInput,
  stagedItemToAssignInput,
  stagedRelationToInput,
} from "@/modules/attendees/components/attendee-create-pane/staged";
import type {
  StagedAssignedItem,
  StagedRelation,
} from "@/modules/attendees/components/attendee-create-pane/types";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  buildCreateInput,
  buildFieldValueState,
  type FieldValueErrors,
  type FieldValueState,
  fieldValueReducer,
  normalizeFieldValues,
  validateAttendeeIdentity,
} from "@/modules/attendees/lib/attendee-form-model";
import type { AttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/** The created attendee fields the pane needs for follow-ups + navigation. */
export type CreatedAttendee = {
  id: string;
  displayId: string;
  guestlist: { slug: string };
};

export type AttendeeCreatePaneDraft = {
  name: string;
  guestlistId: string;
  hasMeaningfulInput: boolean;
};

export type AttendeeCreatePaneProps = {
  eventName: string;
  guestlists: readonly { id: string; name: string }[];
  /** Selected guestlist (header pill) — owned by the container so it can derive
   *  the active fields + eligible items for the picker. */
  selectedGuestlistId: string;
  guestlistName: string;
  /** ACTIVE custom fields of the selected guestlist. */
  activeFields: readonly CustomFieldRecord[];
  /** The event's dates as selector options (empty for date-less events). */
  eventDateOptions: readonly EventDateOption[];
  /** Currently selected attendee dates (owned by the container for item filtering). */
  selectedEventDateIds: readonly string[];
  onSelectEventDates: (next: string[]) => void;
  eligibleItems: readonly AssignableItemOption[];
  relatedCandidates: readonly RelatedCandidate[];
  permissions: AttendeePermissions;
  createAttendee: (
    input: CreateAttendeeInput,
  ) => Promise<CreatedAttendee | undefined>;
  assignItem: (attendeeId: string, input: AssignItemInput) => Promise<unknown>;
  addRelatedAttendee: (
    attendeeId: string,
    input: AddRelatedAttendeeInput,
  ) => Promise<unknown>;
  createAttendeeRemark: (
    attendeeId: string,
    input: CreateAttendeeRemarkInput,
  ) => Promise<unknown>;
  onSelectGuestlist: (guestlistId: string) => void;
  onClose: () => void;
  onCreated: (attendee: CreatedAttendee) => void;
  /** Reports the live draft (name + meaningful-input flag) to the list/row. */
  onDraftChange?: ((draft: AttendeeCreatePaneDraft) => void) | undefined;
  /** Optional initial staged rows (story fixtures / future duplicate flow). */
  initialItems?: readonly StagedAssignedItem[] | undefined;
  initialRelations?: readonly StagedRelation[] | undefined;
  initialNote?: string | undefined;
};

/**
 * Presentational create-attendee canvas pane — the create equivalent of
 * `AttendeeDetailDrawer`. Owns the form/staged state and submit orchestration;
 * all data + persistence arrive as props so it stays story-able. Identity and
 * custom fields submit via the minimal `createAttendee`; staged items, relations
 * and the note persist via existing follow-up mutations after a successful
 * create (interim — folded into one atomic create in Phase 2).
 */
export const AttendeeCreatePane = ({
  eventName,
  guestlists,
  selectedGuestlistId,
  guestlistName,
  activeFields,
  eventDateOptions,
  selectedEventDateIds,
  onSelectEventDates,
  eligibleItems,
  relatedCandidates,
  permissions,
  createAttendee,
  assignItem,
  addRelatedAttendee,
  createAttendeeRemark,
  onSelectGuestlist,
  onClose,
  onCreated,
  onDraftChange,
  initialItems,
  initialRelations,
  initialNote,
}: AttendeeCreatePaneProps) => {
  const t = useTranslation();
  const nameRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState(initialNote ?? "");
  const [items, setItems] = useState<readonly StagedAssignedItem[]>(
    initialItems ?? [],
  );
  const [relations, setRelations] = useState<readonly StagedRelation[]>(
    initialRelations ?? [],
  );
  const [createAnother, setCreateAnother] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [fieldErrors, setFieldErrors] = useState<FieldValueErrors>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Multi-date events require an explicit selection; single/zero-date events do not.
  const datesMissing =
    eventDateOptions.length >= 2 && selectedEventDateIds.length === 0;

  const [fieldValues, dispatch] = useReducer(
    fieldValueReducer,
    {} as FieldValueState,
  );

  // Re-seed the value editor whenever the selected guestlist's fields change.
  useEffect(() => {
    dispatch({ type: "reset", state: buildFieldValueState(activeFields) });
    setFieldErrors({});
  }, [activeFields]);

  // Focus the name field when the pane mounts (opens).
  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const meaningful = hasMeaningfulCreateInput({
    name,
    email,
    fieldValues,
    items,
    relations,
    note,
  });

  useEffect(() => {
    onDraftChange?.({
      name,
      guestlistId: selectedGuestlistId,
      hasMeaningfulInput: meaningful,
    });
  }, [name, selectedGuestlistId, meaningful, onDraftChange]);

  const trimmedName = name.trim();
  const canSubmit =
    trimmedName.length > 0 && trimmedName.length <= 120 && !datesMissing;

  const resetForm = useCallback(() => {
    setName("");
    setEmail("");
    setNote("");
    setItems([]);
    setRelations([]);
    setNameError(undefined);
    setEmailError(undefined);
    setFieldErrors({});
    dispatch({ type: "reset", state: buildFieldValueState(activeFields) });
    nameRef.current?.focus();
  }, [activeFields]);

  const submit = useCallback(async () => {
    if (submitting) return;
    const draft = { name, email, guestlistId: selectedGuestlistId };
    const identityErrors = validateAttendeeIdentity(draft, {
      requireGuestlist: true,
    });
    setNameError(identityErrors.name ? t(identityErrors.name) : undefined);
    setEmailError(identityErrors.email ? t(identityErrors.email) : undefined);
    if (Object.keys(identityErrors).length > 0) return;

    if (datesMissing) {
      setDateError(t("attendees.create.datesRequired"));
      return;
    }
    setDateError(undefined);

    const normalized = normalizeFieldValues(activeFields, fieldValues, t);
    if (!normalized.ok) {
      setFieldErrors(normalized.errors);
      return;
    }
    setFieldErrors({});

    const input = {
      ...buildCreateInput(draft, normalized.entries),
      eventDateIds: [...selectedEventDateIds],
    };
    setSubmitting(true);
    try {
      const created = await createAttendee(input);
      if (!created) return;
      let hadFailure = false;
      for (const item of items) {
        try {
          await assignItem(created.id, stagedItemToAssignInput(item));
        } catch {
          hadFailure = true;
        }
      }
      for (const relation of relations) {
        try {
          await addRelatedAttendee(created.id, stagedRelationToInput(relation));
        } catch {
          hadFailure = true;
        }
      }
      if (note.trim().length > 0) {
        try {
          await createAttendeeRemark(created.id, noteToRemarkInput(note));
        } catch {
          hadFailure = true;
        }
      }

      if (hadFailure) {
        toast.warning(t("attendees.create.createPartial"));
      } else {
        toast.success(t("attendees.create.createSuccess"));
      }

      if (createAnother) {
        resetForm();
      } else {
        onClose();
        onCreated(created);
      }
    } catch (error) {
      const appError = coerceAppError(error);
      if (appError?.path?.[0] === "email") {
        setEmailError(t("attendees.formErrors.emailInvalid"));
      } else if (appError?.path?.[0] === "name") {
        setNameError(t("attendees.formErrors.nameRequired"));
      } else {
        toast.error(t("attendees.create.createError"));
      }
    } finally {
      setSubmitting(false);
    }
  }, [
    activeFields,
    addRelatedAttendee,
    assignItem,
    createAnother,
    createAttendee,
    createAttendeeRemark,
    datesMissing,
    email,
    fieldValues,
    items,
    name,
    note,
    onClose,
    onCreated,
    relations,
    resetForm,
    selectedEventDateIds,
    selectedGuestlistId,
    submitting,
    t,
  ]);

  const requestClose = useCallback(() => {
    if (meaningful) {
      setConfirmOpen(true);
    } else {
      onClose();
    }
  }, [meaningful, onClose]);

  // Escape closes the pane (subject to the unsaved-change guard). A DOM listener
  // on the pane root catches it only when no portaled popover/dialog is open —
  // those handle their own Escape and never bubble here.
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !confirmOpen) requestClose();
    };
    node.addEventListener("keydown", handleKeyDown);
    return () => node.removeEventListener("keydown", handleKeyDown);
  }, [confirmOpen, requestClose]);

  const attendeeName = trimmedName || t("attendees.create.draftName");

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      className="flex min-h-0 flex-1 flex-col outline-none"
    >
      <CreatePaneHeader
        eventName={eventName}
        guestlists={guestlists}
        selectedGuestlistId={selectedGuestlistId}
        disabled={submitting}
        onSelectGuestlist={onSelectGuestlist}
        onClose={requestClose}
      />

      <WorkspacePaneBody>
        <div className="pb-6">
          <CreatePaneIdentitySection
            name={name}
            email={email}
            nameError={nameError}
            emailError={emailError}
            disabled={submitting}
            nameRef={nameRef}
            onNameChange={setName}
            onEmailChange={setEmail}
            onEnterSubmit={() => {
              if (canSubmit) void submit();
            }}
          />

          <CreatePaneDatesSection
            dates={eventDateOptions}
            value={selectedEventDateIds}
            error={dateError}
            disabled={submitting}
            onChange={(next) => {
              onSelectEventDates(next);
              if (next.length > 0) setDateError(undefined);
            }}
          />

          <CreatePaneFieldsSection
            guestlistName={guestlistName}
            activeFields={activeFields}
            values={fieldValues}
            errors={fieldErrors}
            disabled={submitting}
            dispatch={dispatch}
          />

          {datesMissing && permissions.canAssignItems ? (
            <DrawerSection title={t("attendees.create.itemsTitle")}>
              <p className="text-sm text-text-3">
                {t("attendees.create.itemsNeedDates")}
              </p>
            </DrawerSection>
          ) : (
            <CreatePaneItemsSection
              items={items}
              eligibleItems={eligibleItems}
              attendeeName={attendeeName}
              canAdd={permissions.canAssignItems}
              disabled={submitting}
              onAddItems={(staged) =>
                setItems((current) => [...current, ...staged])
              }
              onRemoveItem={(tempId) =>
                setItems((current) =>
                  current.filter((item) => item.tempId !== tempId),
                )
              }
            />
          )}

          <CreatePaneRelatedSection
            relations={relations}
            candidates={relatedCandidates}
            canAdd={permissions.canManageRelated}
            disabled={submitting}
            onAddRelation={(relation) =>
              setRelations((current) => [...current, relation])
            }
            onChangeRelationType={(tempId, relationType) =>
              setRelations((current) =>
                current.map((relation) =>
                  relation.tempId === tempId
                    ? { ...relation, relationType }
                    : relation,
                ),
              )
            }
            onRemoveRelation={(tempId) =>
              setRelations((current) =>
                current.filter((relation) => relation.tempId !== tempId),
              )
            }
          />

          {permissions.canManageAttendeeRemarks ? (
            <CreatePaneNoteSection
              value={note}
              disabled={submitting}
              onChange={setNote}
            />
          ) : null}
        </div>
      </WorkspacePaneBody>

      <CreatePaneFooter
        canSubmit={canSubmit}
        submitting={submitting}
        createAnother={createAnother}
        onCreateAnotherChange={setCreateAnother}
        onCancel={requestClose}
        onSubmit={() => void submit()}
      />

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{t("attendees.create.unsavedTitle")}</DialogTitle>
            <DialogDescription>
              {t("attendees.create.unsavedDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              render={<Button type="button" variant="outline" size="sm" />}
            >
              {t("attendees.create.unsavedCancel")}
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                setConfirmOpen(false);
                onClose();
              }}
            >
              {t("attendees.create.unsavedConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
