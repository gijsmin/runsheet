import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@runsheet/ui/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import type { AttendeeRelationType } from "@runsheet/validation";
import { MoreHorizontalIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { StagedRelation } from "@/modules/attendees/components/attendee-create-pane/types";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import { filterRelatedCandidates } from "@/modules/attendees/lib/related-attendee-picker";
import {
  relationTypeKeys,
  relationTypeLabelKey,
} from "@/modules/attendees/lib/relation-type";

/**
 * Staged related-attendees section. Compact rows (avatar · name · ID · relation
 * pill · overflow) held in client state until create. "+ Add relation" opens a
 * same-event candidate picker; the relation type is a controlled key, editable
 * inline after adding.
 */
export const CreatePaneRelatedSection = ({
  relations,
  candidates,
  canAdd,
  disabled,
  onAddRelation,
  onChangeRelationType,
  onRemoveRelation,
}: {
  relations: readonly StagedRelation[];
  candidates: readonly RelatedCandidate[];
  canAdd: boolean;
  disabled: boolean;
  onAddRelation: (relation: StagedRelation) => void;
  onChangeRelationType: (
    tempId: string,
    relationType: AttendeeRelationType,
  ) => void;
  onRemoveRelation: (tempId: string) => void;
}) => {
  const t = useTranslation();
  const relationLabel = (key: AttendeeRelationType): string =>
    t(relationTypeLabelKey(key) as TranslationKey);

  if (!canAdd && relations.length === 0) return null;

  const stagedIds = new Set(
    relations.map((relation) => relation.relatedAttendeeId),
  );
  const addDialog = canAdd ? (
    <AddRelationDialog
      candidates={candidates}
      stagedIds={stagedIds}
      disabled={disabled}
      relationLabel={relationLabel}
      onAdd={onAddRelation}
    />
  ) : undefined;

  return (
    <DrawerSection
      title={t("attendees.create.relatedTitle")}
      action={relations.length > 0 ? addDialog : undefined}
    >
      {relations.length === 0 ? (
        <AttendeeSectionEmpty
          label={t("attendees.related.emptyTitle")}
          action={addDialog}
        />
      ) : (
        <ul className="overflow-hidden rounded-[10px] border border-border-2 bg-surface">
          {relations.map((relation) => (
            <li
              key={relation.tempId}
              className="flex items-center gap-3 border-border-1 border-b px-4 py-2.5 last:border-b-0"
            >
              <SeededAvatar
                name={relation.name}
                seed={relation.relatedAttendeeId}
                size="sm"
                className="size-[26px] shrink-0 text-or"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground text-sm">
                  {relation.name}
                </span>
                <span className="block truncate font-mono text-or text-text-3">
                  {relation.displayId}
                </span>
              </span>
              <Select
                value={relation.relationType ?? undefined}
                disabled={disabled}
                onValueChange={(next) => {
                  if (next)
                    onChangeRelationType(
                      relation.tempId,
                      next as AttendeeRelationType,
                    );
                }}
              >
                <SelectTrigger
                  size="sm"
                  aria-label={t("attendees.create.relationPlaceholder")}
                  className="h-7 gap-1 rounded-full border-border-2 px-2.5 text-xs"
                >
                  <SelectValue>
                    {relation.relationType ? (
                      relationLabel(relation.relationType)
                    ) : (
                      <span className="text-muted-foreground">
                        {t("attendees.create.relationPlaceholder")}
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end">
                  {relationTypeKeys.map((key) => (
                    <SelectItem key={key} value={key}>
                      {relationLabel(key)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={disabled}
                      aria-label={t("attendees.create.removeRelationAria", {
                        name: relation.name,
                      })}
                      className="size-6 text-text-3 hover:text-foreground"
                    />
                  }
                >
                  <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onRemoveRelation(relation.tempId)}
                  >
                    <Trash2Icon aria-hidden="true" />
                    {t("attendees.related.remove")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}
    </DrawerSection>
  );
};

/** Same-event candidate picker that stages (does not persist) a relation. */
const AddRelationDialog = ({
  candidates,
  stagedIds,
  disabled,
  relationLabel,
  onAdd,
}: {
  candidates: readonly RelatedCandidate[];
  stagedIds: ReadonlySet<string>;
  disabled: boolean;
  relationLabel: (key: AttendeeRelationType) => string;
  onAdd: (relation: StagedRelation) => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<RelatedCandidate | null>(null);
  const [relationType, setRelationType] = useState<AttendeeRelationType | null>(
    null,
  );

  const eligible = useMemo(
    () =>
      filterRelatedCandidates({
        candidates,
        selfId: "",
        relatedIds: stagedIds,
        search: "",
      }),
    [candidates, stagedIds],
  );

  const reset = () => {
    setSelected(null);
    setRelationType(null);
  };

  const confirm = () => {
    if (!selected) return;
    onAdd({
      tempId: crypto.randomUUID(),
      relatedAttendeeId: selected.id,
      name: selected.name,
      displayId: selected.displayId,
      relationType,
    });
    setOpen(false);
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) reset();
      }}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled}
        className="h-6 gap-1 px-2 text-brand text-xs hover:text-brand-hover"
        onClick={() => setOpen(true)}
      >
        <PlusIcon className="size-3" aria-hidden="true" />
        {t("attendees.create.addRelation")}
      </Button>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("attendees.related.addTitle")}</DialogTitle>
          <DialogDescription>
            {t("attendees.related.addDescription")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <Field>
            <FieldLabel htmlFor="create-related-attendee">
              {t("attendees.related.attendeeLabel")}
            </FieldLabel>
            <Combobox
              items={eligible}
              value={selected}
              itemToStringLabel={(candidate: RelatedCandidate) =>
                `${candidate.name} · ${candidate.displayId}`
              }
              itemToStringValue={(candidate: RelatedCandidate) => candidate.id}
              isItemEqualToValue={(item, value) => item.id === value.id}
              onValueChange={(next) => setSelected(next ?? null)}
            >
              <ComboboxInput
                id="create-related-attendee"
                showClear
                placeholder={t("attendees.related.attendeePlaceholder")}
              />
              <ComboboxContent>
                <ComboboxEmpty>
                  {t("attendees.related.noMatches")}
                </ComboboxEmpty>
                <ComboboxList>
                  {(candidate: RelatedCandidate) => (
                    <ComboboxItem key={candidate.id} value={candidate}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {candidate.name}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-or text-text-3">
                        {candidate.displayId}
                      </span>
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </Field>

          <Field>
            <FieldLabel htmlFor="create-related-relation">
              {t("attendees.related.relationLabel")}
            </FieldLabel>
            <Select
              value={relationType ?? undefined}
              onValueChange={(next) =>
                setRelationType(next ? (next as AttendeeRelationType) : null)
              }
            >
              <SelectTrigger id="create-related-relation" className="w-full">
                <SelectValue>
                  {relationType ? (
                    relationLabel(relationType)
                  ) : (
                    <span className="text-muted-foreground">
                      {t("attendees.related.relationPlaceholder")}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {relationTypeKeys.map((key) => (
                  <SelectItem key={key} value={key}>
                    {relationLabel(key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(false)}
          >
            {t("attendees.related.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!selected}
            onClick={confirm}
          >
            {t("attendees.related.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
