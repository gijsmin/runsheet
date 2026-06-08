import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { UserPlusIcon, XIcon } from "lucide-react";

type GuestlistOption = { id: string; name: string };

/**
 * Create-pane header (the create equivalent of `AttendeeDetailHeader`): a subtle
 * add glyph, the "Create attendee" title, the event context (green status dot +
 * event name) with an inline guestlist selector pill, and a close button.
 */
export const CreatePaneHeader = ({
  eventName,
  guestlists,
  selectedGuestlistId,
  disabled,
  onSelectGuestlist,
  onClose,
}: {
  eventName: string;
  guestlists: readonly GuestlistOption[];
  selectedGuestlistId: string;
  disabled: boolean;
  onSelectGuestlist: (guestlistId: string) => void;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const selectedName = guestlists.find(
    (guestlist) => guestlist.id === selectedGuestlistId,
  )?.name;

  return (
    <div className="relative border-border-1 border-b bg-canvas px-5 pt-3 pb-3">
      <div className="flex items-center gap-3">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-brand/40 border-dashed bg-brand-soft text-brand"
          aria-hidden="true"
        >
          <UserPlusIcon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-foreground text-sm">
              {t("attendees.create.title")}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("attendees.create.close")}
              onClick={onClose}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </div>
          <div className="-mt-2 flex min-w-0 flex-wrap items-center gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-text-2 text-xs">
              <span
                className="size-2 shrink-0 rounded-full bg-status-green"
                aria-hidden="true"
              />
              <span className="truncate">{eventName}</span>
            </span>
            <Select
              value={selectedGuestlistId || undefined}
              disabled={disabled}
              onValueChange={(next) => {
                if (next) onSelectGuestlist(next);
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label={t("attendees.create.guestlistLabel")}
                className="h-7 gap-1 rounded-full border-border-2 px-2.5 text-xs"
              >
                <SelectValue>
                  {selectedName ?? (
                    <span className="text-muted-foreground">
                      {t("attendees.fields.guestlistPlaceholder")}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {guestlists.map((guestlist) => (
                  <SelectItem key={guestlist.id} value={guestlist.id}>
                    {guestlist.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
};
