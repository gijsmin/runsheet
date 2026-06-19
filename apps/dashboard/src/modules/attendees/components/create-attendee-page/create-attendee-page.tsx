import { useTranslation } from "@runsheet/i18n";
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
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { CreateAttendeeInput } from "@/modules/attendees/api/use-attendee-mutations";
import type { CreateAttendeeRemarkInput } from "@/modules/attendees/api/use-attendee-remark-mutations";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import { AttendeeDetailContextBar } from "@/modules/attendees/components/attendee-detail-page/attendee-detail-header";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section/types";
import { CreateAttendeeDatesSection } from "@/modules/attendees/components/create-attendee-page/create-attendee-dates-section";
import { CreateAttendeeDetailsSection } from "@/modules/attendees/components/create-attendee-page/create-attendee-details-section";
import { CreateAttendeeDraftSummary } from "@/modules/attendees/components/create-attendee-page/create-attendee-draft-summary";
import { CreateAttendeeHeader } from "@/modules/attendees/components/create-attendee-page/create-attendee-header";
import { CreateAttendeeIdentitySection } from "@/modules/attendees/components/create-attendee-page/create-attendee-identity-section";
import { CreateAttendeeInitialItemsSection } from "@/modules/attendees/components/create-attendee-page/create-attendee-initial-items-section";
import { CreateAttendeeInternalNoteSection } from "@/modules/attendees/components/create-attendee-page/create-attendee-internal-note-section";
import { CreateAttendeeRelatedSection } from "@/modules/attendees/components/create-attendee-page/create-attendee-related-section";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  itemsCountLabel,
  unitsCountLabel,
} from "@/modules/attendees/lib/attendee-detail-item-counts";
import {
  buildFieldValueState,
  type FieldValueErrors,
  type FieldValueState,
  fieldValueReducer,
  normalizeFieldValues,
  validateAttendeeIdentity,
} from "@/modules/attendees/lib/attendee-form-model";
import {
  hasMeaningfulCreateInput,
  isFieldValueEmpty,
  type StagedRelation,
} from "@/modules/attendees/lib/create-attendee-staging";
import {
  buildCreateAttendeeFollowUps,
  buildCreateAttendeeInput,
} from "@/modules/attendees/lib/create-attendee-submit";
import {
  getCreateAttendeeIssues,
  summarizeSelectedDates,
} from "@/modules/attendees/lib/create-attendee-summary";
import {
  getEventDateMode,
  shouldShowAttendeeDateSelector,
  validateAttendeeEventDateSelection,
} from "@/modules/attendees/lib/event-date-behavior";
import { stagedQuantitySource } from "@/modules/attendees/lib/item-assignment/create-item-assignment";
import {
  buildItemAssignmentTable,
  cellKey,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import type { AttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/** The created attendee fields the page needs for navigation. */
export type CreatedAttendee = {
  id: string;
  displayId: string;
  guestlist: { slug: string };
};

export type CreateAttendeePageProps = {
  eventName: string;
  guestlists: readonly { id: string; name: string }[];
  selectedGuestlistId: string;
  guestlistName: string;
  activeFields: readonly CustomFieldRecord[];
  eventDateOptions: readonly EventDateOption[];
  selectedEventDateIds: readonly string[];
  onSelectEventDates: (next: string[]) => void;
  eligibleItems: readonly AssignableItemOption[];
  relatedCandidates: readonly RelatedCandidate[];
  permissions: AttendeePermissions;
  backLabel: string;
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
  onBack: () => void;
  onCancel: () => void;
  onCreated: (attendee: CreatedAttendee) => void;
  onRequestMenu?: (() => void) | undefined;
  /** Story-only seed state. */
  initialName?: string | undefined;
  initialEmail?: string | undefined;
  initialQuantities?: ReadonlyMap<string, number> | undefined;
  initialRelations?: readonly StagedRelation[] | undefined;
  initialNote?: string | undefined;
};

/**
 * Presentational dedicated Create Attendee page. Owns the form/staged state and
 * the submit orchestration; data + persistence arrive as props so it stays
 * story-able. Identity + dates + custom fields submit via the atomic
 * `createAttendee`; staged item quantities, relations and the note persist via
 * the existing follow-up mutations after a successful create.
 */
export const CreateAttendeePage = ({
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
  backLabel,
  createAttendee,
  assignItem,
  addRelatedAttendee,
  createAttendeeRemark,
  onSelectGuestlist,
  onBack,
  onCancel,
  onCreated,
  onRequestMenu,
  initialName,
  initialEmail,
  initialQuantities,
  initialRelations,
  initialNote,
}: CreateAttendeePageProps) => {
  const t = useTranslation();
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialName ?? "");
  const [email, setEmail] = useState(initialEmail ?? "");
  const [note, setNote] = useState(initialNote ?? "");
  const [quantities, setQuantities] = useState<ReadonlyMap<string, number>>(
    () => new Map(initialQuantities ?? []),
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
  const [pendingExit, setPendingExit] = useState<{ run: () => void } | null>(
    null,
  );

  const [fieldValues, dispatch] = useReducer(
    fieldValueReducer,
    {} as FieldValueState,
  );

  // Re-seed the value editor whenever the selected guestlist's fields change.
  useEffect(() => {
    dispatch({ type: "reset", state: buildFieldValueState(activeFields) });
    setFieldErrors({});
  }, [activeFields]);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  // Multi-date events require an explicit selection; single/zero-date do not.
  const dateMode = getEventDateMode(eventDateOptions);
  const datesMissing = !validateAttendeeEventDateSelection(
    dateMode,
    selectedEventDateIds,
  ).ok;

  const table = useMemo(
    () =>
      buildItemAssignmentTable({
        items: eligibleItems,
        selectedDateIds: selectedEventDateIds,
        eventDateOptions,
        source: stagedQuantitySource(quantities),
      }),
    [eligibleItems, selectedEventDateIds, eventDateOptions, quantities],
  );

  const trimmedName = name.trim();
  const nameValid = trimmedName.length > 0 && trimmedName.length <= 120;
  const requiredFieldsComplete = useMemo(
    () =>
      activeFields.every(
        (field) =>
          !field.required || !isFieldValueEmpty(fieldValues[field.id] ?? null),
      ),
    [activeFields, fieldValues],
  );
  const issues = getCreateAttendeeIssues({
    nameValid,
    datesRequiredButEmpty: datesMissing,
    requiredFieldsComplete,
  });
  const canSubmit = issues.length === 0;

  const meaningful = hasMeaningfulCreateInput({
    name,
    email,
    fieldValues,
    stagedItemCount: table.itemCount,
    relations,
    note,
  });

  const datesSummary = summarizeSelectedDates(
    selectedEventDateIds,
    eventDateOptions,
  );
  const items = itemsCountLabel(table.itemCount);
  const units = unitsCountLabel(table.unitCount);
  const itemsValue = `${t(items.key, items.params)} · ${t(units.key, units.params)}`;

  const setQuantity = useCallback(
    (itemId: string, columnKey: string, quantity: number) => {
      setQuantities((prev) => {
        const next = new Map(prev);
        if (quantity <= 0) next.delete(cellKey(itemId, columnKey));
        else next.set(cellKey(itemId, columnKey), quantity);
        return next;
      });
    },
    [],
  );

  const resetForm = useCallback(() => {
    setName("");
    setEmail("");
    setNote("");
    setQuantities(new Map());
    setRelations([]);
    setNameError(undefined);
    setEmailError(undefined);
    setDateError(undefined);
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

    const input = buildCreateAttendeeInput(
      draft,
      normalized.entries,
      selectedEventDateIds,
    );
    setSubmitting(true);
    try {
      const created = await createAttendee(input);
      if (!created) return;
      const followUps = buildCreateAttendeeFollowUps({
        table,
        relations,
        note,
      });
      let hadFailure = false;
      for (const assignInput of followUps.assignInputs) {
        try {
          await assignItem(created.id, assignInput);
        } catch {
          hadFailure = true;
        }
      }
      for (const relationInput of followUps.relationInputs) {
        try {
          await addRelatedAttendee(created.id, relationInput);
        } catch {
          hadFailure = true;
        }
      }
      if (followUps.remarkInput) {
        try {
          await createAttendeeRemark(created.id, followUps.remarkInput);
        } catch {
          hadFailure = true;
        }
      }

      if (hadFailure) toast.warning(t("attendees.create.createPartial"));
      else toast.success(t("attendees.create.createSuccess"));

      if (createAnother) resetForm();
      else onCreated(created);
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
    name,
    note,
    onCreated,
    relations,
    resetForm,
    selectedEventDateIds,
    selectedGuestlistId,
    submitting,
    t,
    table,
  ]);

  const requestExit = useCallback(
    (run: () => void) => {
      if (meaningful) setPendingExit({ run });
      else run();
    },
    [meaningful],
  );

  return (
    <main
      data-component="CreateAttendeePage"
      className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden overscroll-none bg-sb-bg p-3 text-foreground max-lg:p-0"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden overscroll-none rounded-xl border border-border-2 bg-muted max-lg:rounded-none max-lg:border-0">
        <div className="shrink-0">
          <AttendeeDetailContextBar
            listContext={{ backLabel, onBack: () => requestExit(onBack) }}
            onMenu={onRequestMenu}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted">
          <div className="mx-auto max-w-280 px-8 pt-6.5 pb-10 max-lg:max-w-none max-lg:px-4 max-lg:pt-5">
            <CreateAttendeeHeader
              eventName={eventName}
              guestlists={guestlists}
              selectedGuestlistId={selectedGuestlistId}
              canSubmit={canSubmit}
              submitting={submitting}
              disabled={submitting}
              onSelectGuestlist={onSelectGuestlist}
              onCancel={() => requestExit(onCancel)}
              onSubmit={() => void submit()}
            />

            <div className="mt-7 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-8 max-lg:grid-cols-1 max-lg:gap-6">
              <div className="flex min-w-0 flex-col gap-8">
                <CreateAttendeeIdentitySection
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

                <CreateAttendeeDetailsSection
                  guestlistName={guestlistName}
                  activeFields={activeFields}
                  values={fieldValues}
                  errors={fieldErrors}
                  disabled={submitting}
                  dispatch={dispatch}
                />

                <CreateAttendeeDatesSection
                  dates={eventDateOptions}
                  value={selectedEventDateIds}
                  error={dateError}
                  disabled={submitting}
                  onChange={(next) => {
                    onSelectEventDates(next);
                    if (next.length > 0) setDateError(undefined);
                  }}
                />

                {permissions.canAssignItems ? (
                  <CreateAttendeeInitialItemsSection
                    table={table}
                    disabled={submitting}
                    datesPending={datesMissing}
                    onChangeQuantity={setQuantity}
                  />
                ) : null}

                <CreateAttendeeRelatedSection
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
                  <CreateAttendeeInternalNoteSection
                    value={note}
                    disabled={submitting}
                    onChange={setNote}
                  />
                ) : null}
              </div>

              <div className="sticky top-6 min-w-0 max-lg:static">
                <CreateAttendeeDraftSummary
                  eventName={eventName}
                  guestlistName={guestlistName}
                  hasDates={shouldShowAttendeeDateSelector(dateMode)}
                  datesValue={`${datesSummary.selected} of ${datesSummary.total}`}
                  itemsValue={itemsValue}
                  relatedCount={relations.length}
                  requiredFieldsComplete={requiredFieldsComplete}
                  issues={issues}
                  canSubmit={canSubmit}
                  submitting={submitting}
                  createAnother={createAnother}
                  onCreateAnotherChange={setCreateAnother}
                  onSubmit={() => void submit()}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={pendingExit !== null}
        onOpenChange={(next) => {
          if (!next) setPendingExit(null);
        }}
      >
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
                const exit = pendingExit;
                setPendingExit(null);
                exit?.run();
              }}
            >
              {t("attendees.create.unsavedConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
};
