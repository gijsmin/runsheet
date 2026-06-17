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
import { MoreHorizontalIcon, Trash2Icon, UserPlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section/types";
import { AttendeeSectionEmpty } from "@/modules/attendees/components/attendee-section-empty";
import type { StagedRelation } from "@/modules/attendees/lib/create-attendee-staging";
import { filterRelatedCandidates } from "@/modules/attendees/lib/related-attendee-picker";
import {
  relationTypeKeys,
  relationTypeLabelKey,
} from "@/modules/attendees/lib/relation-type";

/**
 * Staged related-attendees section: compact rows (name · ID · relation pill ·
 * overflow) held in client state until create. "+ Add relation" opens a
 * same-event candidate picker; the relation type is editable inline after
 * adding. Persisted via `addRelatedAttendee` after the attendee is created.
 * Mirrors the detail-page RelatedSection (BlockHeader + Surface, no avatar).
 */
export const CreateAttendeeRelatedSection = ({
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

  const isEmpty = relations.length === 0;
  const stagedIds = new Set(
    relations.map((relation) => relation.relatedAttendeeId),
  );
  const renderAddDialog = (trigger: "compact" | "row") =>
    canAdd ? (
      <AddRelationDialog
        candidates={candidates}
        stagedIds={stagedIds}
        disabled={disabled}
        trigger={trigger}
        relationLabel={relationLabel}
        onAdd={onAddRelation}
      />
    ) : null;

  return (
    <section className="w-full min-w-0">
      <BlockHeader
        title={t("attendees.create.relatedTitle")}
        count={relations.length || undefined}
      />
      {isEmpty ? (
        <AttendeeSectionEmpty
          label={t("attendees.related.emptyTitle")}
          action={renderAddDialog("compact")}
        />
      ) : (
        <Surface>
          {relations.map((relation) => (
            <div
              key={relation.tempId}
              className="flex items-center gap-3 px-3.5 py-2.5 [&+&]:border-border-1 [&+&]:border-t"
            >
              <SeededAvatar
                name={relation.name}
                seed={relation.relatedAttendeeId}
                size="sm"
                className="size-7 shrink-0 text-or"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">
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
            </div>
          ))}
          {renderAddDialog("row")}
        </Surface>
      )}
    </section>
  );
};

/** Same-event candidate picker that stages (does not persist) a relation. */
const AddRelationDialog = ({
  candidates,
  stagedIds,
  disabled,
  trigger,
  relationLabel,
  onAdd,
}: {
  candidates: readonly RelatedCandidate[];
  stagedIds: ReadonlySet<string>;
  disabled: boolean;
  /** `compact` = empty-state button; `row` = full-width footer add row. */
  trigger: "compact" | "row";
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
      {trigger === "row" ? (
        <Button
          type="button"
          variant="ghost"
          disabled={disabled}
          onClick={() => setOpen(true)}
          // Quiet full-width footer add row (matches the detail-page inline
          // add-action pattern): only a top divider, brand label.
          className="flex h-auto w-full justify-start gap-2 rounded-none border-border-1 border-x-0 border-t border-b-0 px-3.5 py-2.5 font-medium text-brand text-xs hover:bg-hover"
        >
          <UserPlusIcon className="size-3.5" aria-hidden="true" />
          {t("attendees.create.addRelation")}
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          <UserPlusIcon className="size-3" aria-hidden="true" />
          {t("attendees.create.addRelation")}
        </Button>
      )}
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
