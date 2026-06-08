import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Dialog, DialogTrigger } from "@runsheet/ui/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ListChecksIcon, MoreHorizontalIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DestructiveConfirmationDialogContent } from "@/components/drawer/drawer-section";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { mapChangeGuestlistItemErrorKey } from "@/modules/attendees/lib/assigned-items-errors";

type AttendeeDetailActionsMenuProps = {
  attendeeName: string;
  attendeeEmail: string | null;
  /** Stable seed for the confirmation card avatar (the attendee id). */
  seed: string;
  /** `attendee.delete` + soft-delete eligibility (the backend stays authoritative). */
  canDelete: boolean;
  /** `attendee.change_guestlist` + not archived (the backend stays authoritative). */
  canChangeGuestlist: boolean;
  /** ACTIVE guestlists for the change-guestlist submenu. */
  guestlists: readonly { id: string; name: string }[];
  /** The attendee's current guestlist id (the selected radio value). */
  currentGuestlistId: string;
  deleteAttendee: () => Promise<unknown>;
  changeGuestlist: (guestlistId: string) => Promise<unknown>;
  onDeleted: () => void;
  onChanged: () => void;
};

/**
 * Contextual header overflow (⋯) menu for the attendee drawer (CONFIRMED PRODUCT
 * DECISION — change-guestlist is relocated here from the Overview grid). Holds a
 * "Change guestlist" radio submenu (gated by `attendee.change_guestlist`) and a
 * destructive delete behind a confirmation (gated by `attendee.delete` +
 * soft-delete eligibility). Renders nothing when neither action is available so
 * the header stays clean. Restore has no addressable surface here: the detail
 * query never returns a soft-deleted attendee.
 */
export const AttendeeDetailActionsMenu = ({
  attendeeName,
  attendeeEmail,
  seed,
  canDelete,
  canChangeGuestlist,
  guestlists,
  currentGuestlistId,
  deleteAttendee,
  changeGuestlist,
  onDeleted,
  onChanged,
}: AttendeeDetailActionsMenuProps) => {
  const t = useTranslation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!canDelete && !canChangeGuestlist) return null;

  const runDelete = () => {
    setBusy(true);
    void deleteAttendee()
      .then(() => {
        toast.success(t("attendees.delete.success"));
        setConfirmOpen(false);
        onDeleted();
      })
      .catch((error) => {
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(error))));
      })
      .finally(() => setBusy(false));
  };

  const runChangeGuestlist = (guestlistId: string) => {
    if (guestlistId === currentGuestlistId) return;
    void changeGuestlist(guestlistId)
      .then(() => {
        toast.success(t("attendees.changeGuestlist.success"));
        onChanged();
      })
      .catch((error) => {
        const itemErrorKey = mapChangeGuestlistItemErrorKey(error);
        toast.error(
          t(itemErrorKey ?? getSafeAppErrorMessageKey(coerceAppError(error))),
        );
      });
  };

  return (
    <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="size-7 shrink-0 border-border-2 bg-surface text-text-3 shadow-xs hover:text-foreground"
              aria-label={t("attendees.detail.actionsMenu")}
            />
          }
        >
          <MoreHorizontalIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {canChangeGuestlist ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <ListChecksIcon aria-hidden="true" />
                {t("attendees.changeGuestlist.menuLabel")}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="max-h-64 w-52 overflow-y-auto">
                <DropdownMenuRadioGroup
                  value={currentGuestlistId}
                  onValueChange={runChangeGuestlist}
                >
                  {guestlists.map((guestlist) => (
                    <DropdownMenuRadioItem
                      key={guestlist.id}
                      value={guestlist.id}
                    >
                      <span className="truncate">{guestlist.name}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ) : null}
          {canChangeGuestlist && canDelete ? <DropdownMenuSeparator /> : null}
          {canDelete ? (
            <DialogTrigger
              render={
                <DropdownMenuItem variant="destructive">
                  <Trash2Icon aria-hidden="true" />
                  {t("attendees.delete.button")}
                </DropdownMenuItem>
              }
            />
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <DestructiveConfirmationDialogContent
        title={t("attendees.delete.confirmTitle")}
        description={t("attendees.delete.dangerDescription")}
        entity={{ name: attendeeName, email: attendeeEmail ?? "", seed }}
        confirmLabel={t("attendees.delete.confirm")}
        confirmDisabled={busy}
        onConfirm={runDelete}
      />
    </Dialog>
  );
};
