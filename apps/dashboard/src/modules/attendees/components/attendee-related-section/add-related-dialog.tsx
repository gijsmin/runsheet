import { type TranslationKey, useTranslation } from "@runsheet/i18n";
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
import { Field, FieldLabel } from "@runsheet/ui/components/ui/field";
import type { AttendeeRelationType } from "@runsheet/validation";
import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import { filterRelatedCandidates } from "@/modules/attendees/lib/related-attendee-picker";
import {
  relationTypeKeys,
  relationTypeLabelKey,
  relationTypeMatches,
} from "@/modules/attendees/lib/relation-type";
import type { RelatedCandidate } from "./types";

export const AddRelatedDialog = ({
  selfId,
  candidates,
  relatedIds,
  addRelatedAttendee,
  onAdded,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
}: {
  selfId: string;
  candidates: readonly RelatedCandidate[];
  relatedIds: ReadonlySet<string>;
  addRelatedAttendee: (input: AddRelatedAttendeeInput) => Promise<unknown>;
  onAdded: () => void;
  /** Controlled open state. When omitted the dialog owns its own open state. */
  open?: boolean | undefined;
  onOpenChange?: ((next: boolean) => void) | undefined;
  /** Hide the built-in trigger button (for controlled / external triggers). */
  hideTrigger?: boolean | undefined;
}) => {
  const t = useTranslation();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (isControlled) onOpenChange?.(next);
    else setInternalOpen(next);
  };
  const [selected, setSelected] = useState<RelatedCandidate | null>(null);
  const [relationType, setRelationType] = useState<AttendeeRelationType | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eligible = useMemo(
    () =>
      filterRelatedCandidates({
        candidates,
        selfId,
        relatedIds,
        search: "",
      }),
    [candidates, selfId, relatedIds],
  );

  const relationLabel = (key: AttendeeRelationType): string =>
    t(relationTypeLabelKey(key) as TranslationKey);

  const reset = () => {
    setSelected(null);
    setRelationType(null);
    setError(null);
    setBusy(false);
  };

  const submit = () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    void addRelatedAttendee({
      relatedAttendeeId: selected.id,
      ...(relationType ? { relationType } : {}),
    })
      .then(() => {
        toast.success(t("attendees.related.addSuccess"));
        setOpen(false);
        reset();
        onAdded();
      })
      .catch(() => {
        setError(t("attendees.related.addError"));
      })
      .finally(() => setBusy(false));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) reset();
      }}
    >
      {hideTrigger ? null : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 gap-1 px-2 text-brand text-xs hover:text-brand-hover"
          onClick={() => setOpen(true)}
        >
          <PlusIcon className="size-3" aria-hidden="true" />
          {t("attendees.related.add")}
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
            <FieldLabel htmlFor="related-attendee">
              {t("attendees.related.attendeeLabel")}
            </FieldLabel>
            <Combobox
              items={eligible}
              value={selected}
              disabled={busy}
              itemToStringLabel={(candidate) =>
                `${candidate.name} · ${candidate.displayId}`
              }
              itemToStringValue={(candidate) => candidate.id}
              isItemEqualToValue={(item, value) => item.id === value.id}
              onValueChange={(next) => setSelected(next ?? null)}
            >
              <ComboboxInput
                id="related-attendee"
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
            <FieldLabel htmlFor="related-relation">
              {t("attendees.related.relationLabel")}
            </FieldLabel>
            <Combobox
              items={relationTypeKeys}
              value={relationType}
              disabled={busy}
              itemToStringLabel={relationLabel}
              itemToStringValue={(key) => key}
              isItemEqualToValue={(item, value) => item === value}
              filter={(item, query) =>
                relationTypeMatches(item, query, relationLabel(item))
              }
              onValueChange={(next) => setRelationType(next ?? null)}
            >
              <ComboboxInput
                id="related-relation"
                showClear
                placeholder={t("attendees.related.relationPlaceholder")}
              />
              <ComboboxContent>
                <ComboboxEmpty>
                  {t("attendees.related.relationNoMatches")}
                </ComboboxEmpty>
                <ComboboxList>
                  {(key: AttendeeRelationType) => (
                    <ComboboxItem key={key} value={key}>
                      {relationLabel(key)}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </Field>

          {error ? <p className="text-destructive text-sm">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => setOpen(false)}
          >
            {t("attendees.related.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || !selected}
            onClick={submit}
          >
            {t("attendees.related.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
