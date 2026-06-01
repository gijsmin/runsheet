import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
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
import type { AttendeeRelationType } from "@runsheet/validation";
import { Link } from "@tanstack/react-router";
import { MoreHorizontalIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { AddRelatedAttendeeInput } from "@/modules/attendees/api/use-related-attendee-mutations";
import { ATTENDEES_DRAWER_TO } from "@/modules/attendees/components/attendee-detail-tabs";
import type { AttendeeRelated } from "@/modules/attendees/lib/attendee-detail-records";
import {
  getAttendeeStatusLabelKey,
  getAttendeeStatusTone,
} from "@/modules/attendees/lib/attendee-detail-status";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { filterRelatedCandidates } from "@/modules/attendees/lib/related-attendee-picker";
import {
  isRelationTypeKey,
  relationTypeKeys,
  relationTypeLabelKey,
  relationTypeMatches,
} from "@/modules/attendees/lib/relation-type";

export type RelatedCandidate = {
  id: string;
  name: string;
  displayId: string;
};

export type AttendeeRelatedSectionProps = {
  selfId: string;
  /** Route params for the row link to each related attendee's clean URL. */
  workspaceSlug: string;
  eventSlug: string;
  relatedAttendees: readonly AttendeeRelated[];
  /** Same-event attendees the picker draws from (server re-enforces same-event). */
  candidates: readonly RelatedCandidate[];
  /** `attendee.related.manage` gates add/remove; view-only otherwise. */
  canManage: boolean;
  addRelatedAttendee: (input: AddRelatedAttendeeInput) => Promise<unknown>;
  removeRelatedAttendee: (relatedAttendeeId: string) => Promise<unknown>;
  onChanged: () => void;
};

/**
 * Related-attendees list inside the Overview tab (spec 0029 §UI Notes — there is
 * no standalone Related tab). Lists same-event links (name + display ID +
 * optional relation type) with add (a same-event picker excluding self +
 * already-related) and remove for `attendee.related.manage`. The backend stays
 * authoritative on same-event/self-link/duplicate rules.
 */
export const AttendeeRelatedSection = ({
  selfId,
  workspaceSlug,
  eventSlug,
  relatedAttendees,
  candidates,
  canManage,
  addRelatedAttendee,
  removeRelatedAttendee,
  onChanged,
}: AttendeeRelatedSectionProps) => {
  const t = useTranslation();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const relatedIds = useMemo(
    () => new Set(relatedAttendees.map((link) => link.attendee.id)),
    [relatedAttendees],
  );

  // Stored relation is a stable key → translated label. An unknown/legacy value
  // (shouldn't occur) falls back to the stored text, never a raw key.
  const relationLabel = (value: string | null): string | null => {
    if (!value) return null;
    if (isRelationTypeKey(value)) {
      return t(relationTypeLabelKey(value) as TranslationKey);
    }
    return value;
  };

  return (
    <DrawerSection
      title={t("attendees.overview.relatedTitle")}
      action={
        canManage ? (
          <AddRelatedDialog
            selfId={selfId}
            candidates={candidates}
            relatedIds={relatedIds}
            addRelatedAttendee={addRelatedAttendee}
            onAdded={onChanged}
          />
        ) : undefined
      }
    >
      {relatedAttendees.length > 0 ? (
        <ul className="overflow-hidden rounded-[10px] border border-border-2">
          {relatedAttendees.map((link) => {
            const status = link.attendee.status;
            const showStatus =
              status === "PENDING" ||
              status === "APPROVED" ||
              status === "DECLINED";
            const removing = removingId === link.id;
            const removeRelated = () => {
              setRemovingId(link.id);
              void removeRelatedAttendee(link.attendee.id)
                .then(() => {
                  toast.success(t("attendees.related.removeSuccess"));
                  onChanged();
                })
                .catch(() => {
                  toast.error(t("attendees.related.removeError"));
                })
                .finally(() => setRemovingId(null));
            };
            return (
              <li
                key={link.id}
                className="group relative grid min-w-0 grid-cols-[26px_minmax(0,1fr)_auto_24px] items-center gap-2.5 border-border-1 border-b px-3.5 py-2.5 transition-colors last:border-b-0 hover:bg-hover"
              >
                {/* Full-row overlay link to the related attendee's clean URL,
                    scoped to their guestlist; the overflow action sits above it. */}
                <Link
                  to={ATTENDEES_DRAWER_TO}
                  params={{
                    workspaceSlug,
                    eventSlug,
                    drawerSegment: link.attendee.guestlist.slug,
                    drawerDetailSegment: link.attendee.displayId,
                    drawerTabSegment: undefined,
                  }}
                  search={DEFAULT_ATTENDEE_LIST_SEARCH}
                  aria-label={t("attendees.related.openAria", {
                    name: link.attendee.name,
                  })}
                  className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-soft"
                />
                <SeededAvatar
                  name={link.attendee.name}
                  seed={link.attendee.id}
                  size="xs"
                  className="size-[26px] text-or"
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-foreground text-sm">
                    {link.attendee.name}
                  </span>
                  <span className="block truncate text-text-3 text-xs leading-tight">
                    {relatedMetadata({
                      relation: relationLabel(link.relationType),
                      guestlistName: link.attendee.guestlist.name,
                      displayId: link.attendee.displayId,
                    })}
                  </span>
                </span>
                {showStatus ? (
                  <StatusBadge
                    tone={getAttendeeStatusTone(status)}
                    label={t(getAttendeeStatusLabelKey(status))}
                  />
                ) : (
                  <span aria-hidden="true" />
                )}
                {canManage ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="relative z-10 size-6 text-text-3 hover:text-foreground"
                          disabled={removing}
                          aria-label={t("attendees.related.removeAria", {
                            name: link.attendee.name,
                          })}
                        />
                      }
                    >
                      <MoreHorizontalIcon
                        className="size-4"
                        aria-hidden="true"
                      />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={removing}
                        onClick={removeRelated}
                      >
                        {t("attendees.related.remove")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <span aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-text-3 text-xs">
          {t("attendees.related.emptyDescription")}
        </p>
      )}
    </DrawerSection>
  );
};

const relatedMetadata = ({
  relation,
  guestlistName,
  displayId,
}: {
  relation: string | null;
  guestlistName: string;
  displayId: string;
}): string => {
  const parts = relation
    ? [relation, guestlistName, displayId]
    : [guestlistName, displayId];
  return parts.join(" · ");
};

const AddRelatedDialog = ({
  selfId,
  candidates,
  relatedIds,
  addRelatedAttendee,
  onAdded,
}: {
  selfId: string;
  candidates: readonly RelatedCandidate[];
  relatedIds: ReadonlySet<string>;
  addRelatedAttendee: (input: AddRelatedAttendeeInput) => Promise<unknown>;
  onAdded: () => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<RelatedCandidate | null>(null);
  // Stored as the stable relation key (or null); the API never receives a label.
  const [relationType, setRelationType] = useState<AttendeeRelationType | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Exclude self + already-related; the Combobox owns the text filtering.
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
    // Relation is optional; send the stable key only when one is chosen, never
    // a translated label (the API enforces the same key set).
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
