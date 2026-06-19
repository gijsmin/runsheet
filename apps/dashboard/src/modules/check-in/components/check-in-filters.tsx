import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import type { Ref } from "react";
import { SearchIcon } from "lucide-react";
import type { CheckInSegment, CheckInShowing } from "../lib/check-in-search";

const GUESTLIST_ALL = "all";

type Props = {
  q: string;
  onSearchChange: (value: string) => void;
  segment: CheckInSegment;
  onSegmentChange: (segment: CheckInSegment) => void;
  counts: { all: number; notIn: number; checkedIn: number; issues: number };
  single: boolean;
  showing: CheckInShowing;
  onShowingChange: (showing: CheckInShowing) => void;
  showingCounts: { everyone: number; attending: number; notAttending: number };
  activeDateLabel: string;
  /** Fully-filtered match count, shown as the list headline above the rows. */
  totalCount: number;
  guestlists: { id: string; name: string }[];
  guestlistId: string | null;
  onGuestlistChange: (guestlistId: string | null) => void;
  searchRef?: Ref<HTMLInputElement>;
};

/** Compact queue filters: search, status segments, Showing + guestlist scopes. */
export const CheckInFilters = ({
  q,
  onSearchChange,
  segment,
  onSegmentChange,
  counts,
  single,
  showing,
  onShowingChange,
  showingCounts,
  activeDateLabel,
  totalCount,
  guestlists,
  guestlistId,
  onGuestlistChange,
  searchRef,
}: Props) => {
  const t = useTranslation();

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative">
        <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-4 text-text-3" />
        <Input
          ref={searchRef}
          value={q}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t("events.checkIn.search.placeholder")}
          aria-label={t("events.checkIn.search.placeholder")}
          className="pr-9 pl-8 text-[13.5px]"
        />
        <Kbd className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-2.5 hidden sm:flex">
          {t("events.checkIn.search.hint")}
        </Kbd>
      </div>

      <SegmentedControl<CheckInSegment>
        ariaLabel={t("events.checkIn.title")}
        value={segment}
        onValueChange={onSegmentChange}
        options={[
          {
            value: "all",
            label: (
              <Seg label={t("events.checkIn.segment.all")} count={counts.all} />
            ),
          },
          {
            value: "not-in",
            label: (
              <Seg
                label={t("events.checkIn.segment.notIn")}
                count={counts.notIn}
              />
            ),
          },
          {
            value: "checked-in",
            label: (
              <Seg
                label={t("events.checkIn.segment.checkedIn")}
                count={counts.checkedIn}
              />
            ),
          },
          {
            value: "issues",
            label: (
              <Seg
                label={t("events.checkIn.segment.issues")}
                count={counts.issues}
              />
            ),
          },
        ]}
      />

      <div className="flex items-center gap-2 text-[11px] text-text-3">
        <span className="shrink-0 font-medium text-text-2 tabular-nums">
          {totalCount}
        </span>
        {!single && (
          <>
            <span className="text-text-4">·</span>
            <span className="min-w-0 truncate">{activeDateLabel}</span>
          </>
        )}
        <span className="flex-1" />
        {!single && (
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="shrink-0">
              {t("events.checkIn.showing.label")}
            </span>
            <Select
              value={showing}
              onValueChange={(value) =>
                onShowingChange(value as CheckInShowing)
              }
            >
              <SelectTrigger
                size="sm"
                className="h-7 text-[11px]"
                aria-label={t("events.checkIn.showing.label")}
              >
                <SelectValue>
                  {(value: string) =>
                    value === "attending"
                      ? t("events.checkIn.showing.attending", {
                          date: activeDateLabel,
                        })
                      : value === "not-attending"
                        ? t("events.checkIn.showing.notAttending", {
                            date: activeDateLabel,
                          })
                        : t("events.checkIn.showing.everyone")
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="everyone">
                  {t("events.checkIn.showing.everyone")} (
                  {showingCounts.everyone})
                </SelectItem>
                <SelectItem value="attending">
                  {t("events.checkIn.showing.attending", {
                    date: activeDateLabel,
                  })}{" "}
                  ({showingCounts.attending})
                </SelectItem>
                <SelectItem value="not-attending">
                  {t("events.checkIn.showing.notAttending", {
                    date: activeDateLabel,
                  })}{" "}
                  ({showingCounts.notAttending})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        {guestlists.length > 0 && (
          <Select
            value={guestlistId ?? GUESTLIST_ALL}
            onValueChange={(value) =>
              onGuestlistChange(value === GUESTLIST_ALL ? null : value)
            }
          >
            <SelectTrigger
              size="sm"
              className="h-7"
              aria-label={t("events.checkIn.guestlist.label")}
            >
              <SelectValue>
                {(value: string) =>
                  value === GUESTLIST_ALL
                    ? t("events.checkIn.guestlist.all")
                    : (guestlists.find((g) => g.id === value)?.name ??
                      t("events.checkIn.guestlist.all"))
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={GUESTLIST_ALL}>
                {t("events.checkIn.guestlist.all")}
              </SelectItem>
              {guestlists.map((guestlist) => (
                <SelectItem key={guestlist.id} value={guestlist.id}>
                  {guestlist.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
};

const Seg = ({ label, count }: { label: string; count: number }) => (
  <span className="flex items-center gap-1.5 text-[11.5px]">
    {label}
    <span className="text-[10px] text-text-3 tabular-nums">{count}</span>
  </span>
);
