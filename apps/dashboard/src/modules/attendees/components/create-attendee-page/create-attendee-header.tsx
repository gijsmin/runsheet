import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { UserPlusIcon } from "lucide-react";

/**
 * Create Attendee content header: icon + title + local "Draft" badge, the
 * event name and a guestlist selector, and the primary actions. Per the product
 * decision there is no "Save draft" / autosave — only Cancel + Create attendee.
 */
export const CreateAttendeeHeader = ({
  eventName,
  guestlists,
  selectedGuestlistId,
  canSubmit,
  submitting,
  disabled,
  onSelectGuestlist,
  onCancel,
  onSubmit,
}: {
  eventName: string;
  guestlists: readonly { id: string; name: string }[];
  selectedGuestlistId: string;
  canSubmit: boolean;
  submitting: boolean;
  disabled: boolean;
  onSelectGuestlist: (guestlistId: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}) => {
  const t = useTranslation();
  const selectedName =
    guestlists.find((guestlist) => guestlist.id === selectedGuestlistId)
      ?.name ?? "";

  return (
    <header className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-soft-fg"
          aria-hidden="true"
        >
          <UserPlusIcon className="size-4.5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-semibold text-foreground text-xl leading-tight tracking-tight">
              {t("attendees.create.title")}
            </h1>
            <StatusBadge
              label={t("attendees.create.draftLabel")}
              tone="warning"
              variant="outline"
              className="h-5.5 pr-2.5 pl-2 text-xxs"
            />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-text-2 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden />
              {eventName}
            </span>
            <span className="text-text-4" aria-hidden>
              ·
            </span>
            <Select
              value={selectedGuestlistId}
              disabled={disabled}
              onValueChange={(next) => {
                if (next) onSelectGuestlist(next);
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label={t("attendees.create.guestlistLabel")}
                className="h-7 gap-1 rounded-full border-border-2 bg-card px-2.5 font-medium text-foreground text-xs shadow-none"
              >
                <SelectValue>{selectedName}</SelectValue>
              </SelectTrigger>
              <SelectContent align="start">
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
      <div className="flex shrink-0 items-center gap-2 max-lg:hidden">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={submitting}
          onClick={onCancel}
        >
          {t("attendees.create.cancel")}
        </Button>
        <Button
          type="button"
          variant="default"
          size="sm"
          disabled={!canSubmit || submitting}
          onClick={onSubmit}
        >
          {t("attendees.create.submit")}
        </Button>
      </div>
    </header>
  );
};
