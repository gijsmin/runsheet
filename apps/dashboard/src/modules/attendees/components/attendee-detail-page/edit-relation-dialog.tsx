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
import { useEffect, useState } from "react";
import {
  relationTypeKeys,
  relationTypeLabelKey,
  relationTypeMatches,
} from "@/modules/attendees/lib/relation-type";

/**
 * Controlled dialog to change an existing related attendee's relationship type.
 * The attendee itself is fixed (shown in the header); only the relation key is
 * editable. The mutation (remove + re-add, since there is no update mutation),
 * toast, and refetch live in the route container behind `onSubmit`, which
 * resolves `true` on success so the dialog closes only when persisted.
 */
export const EditRelationDialog = ({
  open,
  onOpenChange,
  attendeeName,
  initialRelationType,
  busy,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  attendeeName: string;
  initialRelationType: AttendeeRelationType | null;
  busy: boolean;
  onSubmit: (relationType: AttendeeRelationType | null) => Promise<boolean>;
}) => {
  const t = useTranslation();
  const [relationType, setRelationType] = useState<AttendeeRelationType | null>(
    initialRelationType,
  );

  // Reset the picker to the current value each time the dialog opens.
  useEffect(() => {
    if (open) setRelationType(initialRelationType);
  }, [open, initialRelationType]);

  const relationLabel = (key: AttendeeRelationType): string =>
    t(relationTypeLabelKey(key) as TranslationKey);

  const submit = async () => {
    const ok = await onSubmit(relationType);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("attendees.related.editTitle")}</DialogTitle>
          <DialogDescription>{attendeeName}</DialogDescription>
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="edit-relation">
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
              id="edit-relation"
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

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {t("attendees.related.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => void submit()}
          >
            {t("attendees.related.editConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
