import { m } from "@runsheet/i18n2/messages";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { Card, CardContent } from "@runsheet/ui/components/ui/card";
import { Progress } from "@runsheet/ui/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@runsheet/ui/components/ui/table";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "@/components/site/icons";

/**
 * Pure-HTML/CSS product preview (no screenshot asset). The sample data is illustrative
 * and stays in English; the localized `aria-label` + `role="img"` collapse the inner rows
 * for assistive tech, so the decorative detail isn't announced.
 */

type Status = "approved" | "pending" | "declined";

const STATUS: Record<
  Status,
  { label: string; tone: "danger" | "success" | "warning" }
> = {
  approved: {
    label: "Approved",
    tone: "success",
  },
  pending: {
    label: "Pending",
    tone: "warning",
  },
  declined: {
    label: "Declined",
    tone: "danger",
  },
};

const CHIPS: ReadonlyArray<{ label: string; count: string; swatch?: string }> =
  [
    { label: "All", count: "1,284" },
    { label: "Crew", count: "214", swatch: "#2A6021" },
    { label: "Artists", count: "86", swatch: "#B26A00" },
    { label: "VIP", count: "142", swatch: "#843764" },
    { label: "Press", count: "48", swatch: "#2E3D78" },
  ];

type Row = {
  initials: string;
  name: string;
  id: string;
  list: string;
  avatarBg: string;
  avatarFg: string;
  status: Status;
  checkedIn: boolean;
};

const ROWS: ReadonlyArray<Row> = [
  {
    initials: "MR",
    name: "Mara Reyes",
    id: "ART-17",
    list: "Artists",
    avatarBg: "#FEE4D6",
    avatarFg: "#8A3F12",
    status: "approved",
    checkedIn: true,
  },
  {
    initials: "JT",
    name: "Jonah Tate",
    id: "CRW-92",
    list: "Crew",
    avatarBg: "#E2F3DC",
    avatarFg: "#2A6021",
    status: "approved",
    checkedIn: true,
  },
  {
    initials: "SL",
    name: "Sofia Lindqvist",
    id: "PRS-12",
    list: "Press",
    avatarBg: "#DDE4F8",
    avatarFg: "#2E3D78",
    status: "pending",
    checkedIn: false,
  },
  {
    initials: "DO",
    name: "Deon Okoro",
    id: "VIP-04",
    list: "VIP",
    avatarBg: "#F7E1F0",
    avatarFg: "#843764",
    status: "declined",
    checkedIn: false,
  },
];

export function HeroDashboardMockup() {
  return (
    <Card
      role="img"
      aria-label={m.web_mock_aria()}
      className="w-full min-w-0 rounded-2xl border-border-2 bg-surface shadow-lift"
    >
      {/* window bar */}
      <div className="flex h-9 items-center gap-2.5 border-b border-border-1 bg-surface-2 px-3.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-border-3" />
          <span className="size-2.5 rounded-full bg-border-3" />
          <span className="size-2.5 rounded-full bg-border-3" />
        </span>
        <span className="label ml-1 truncate text-[11px] text-text-3">
          attendees — Summer Open Air '26
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium text-status-green-fg">
          <span
            className="pulse-ok size-1.5 rounded-full bg-status-green"
            aria-hidden="true"
          />
          LIVE
        </span>
      </div>

      <CardContent className="flex flex-col gap-3.5 p-4">
        {/* stat tiles */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Card className="rounded-lg border-border-1 bg-surface-2">
            <CardContent className="p-3">
              <div className="label text-[9.5px] text-text-3">Attendees</div>
              <div className="mt-1 font-mono text-[19px] font-semibold tracking-tight">
                1,284
              </div>
              <div className="mt-0.5 text-[10.5px] text-text-3">
                across 6 guestlists
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg border-border-1 bg-surface-2">
            <CardContent className="p-3">
              <div className="label flex items-center gap-1.5 text-[9.5px] text-text-3">
                <span className="size-1.5 rounded-full bg-status-green" />
                Approved
              </div>
              <div className="mt-1 font-mono text-[19px] font-semibold tracking-tight text-status-green-fg">
                1,003
              </div>
              <div className="mt-0.5 text-[10.5px] text-text-3">
                78% of attendees
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg border-border-1 bg-surface-2">
            <CardContent className="p-3">
              <div className="label flex items-center gap-1.5 text-[9.5px] text-text-3">
                <span className="size-1.5 rounded-full bg-status-yellow" />
                Pending
              </div>
              <div className="mt-1 font-mono text-[19px] font-semibold tracking-tight text-status-yellow-fg">
                237
              </div>
              <div className="mt-0.5 text-[10.5px] text-text-3">
                awaiting review
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg border-brand/20 bg-brand-soft/60 ring-1 ring-inset ring-brand/10">
            <CardContent className="p-3">
              <div className="label text-[9.5px] text-brand-soft-fg/80">
                Checked in
              </div>
              <div className="mt-1 font-mono text-[19px] font-semibold tracking-tight text-brand-soft-fg">
                612
              </div>
              <Progress
                value={61}
                aria-hidden="true"
                className="mt-1.5"
                trackClassName="h-1 bg-surface/70"
                indicatorClassName="bg-brand"
              />
              <div className="mt-1 text-[10.5px] text-brand-soft-fg/70">
                61% of approved
              </div>
            </CardContent>
          </Card>
        </div>

        {/* guestlist filter chips */}
        <div className="flex flex-wrap gap-1.5">
          {CHIPS.map((chip, i) => (
            <span
              key={chip.label}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium",
                i === 0
                  ? "border-brand/20 bg-brand-soft text-brand-soft-fg"
                  : "border-border-2 bg-surface text-text-2",
              )}
            >
              {chip.swatch ? (
                <span
                  className="size-2 rounded-[3px]"
                  style={{ background: chip.swatch }}
                />
              ) : null}
              {chip.label}{" "}
              <span
                className={cn(
                  "font-mono text-[10px]",
                  i === 0 ? "text-brand-soft-fg/70" : "text-text-3",
                )}
              >
                {chip.count}
              </span>
            </span>
          ))}
        </div>

        {/* attendee table */}
        <div className="overflow-hidden rounded-lg border border-border-1">
          <Table className="table-fixed border-collapse text-[12.5px]">
            <TableHeader>
              <TableRow className="bg-surface-2 text-left hover:bg-surface-2">
                <TableHead className="label h-auto w-[45%] border-b border-border-1 px-3 py-2 text-[10px] font-medium text-text-3">
                  Attendee
                </TableHead>
                <TableHead className="label hidden h-auto border-b border-border-1 px-3 py-2 text-[10px] font-medium text-text-3 sm:table-cell">
                  Guestlist
                </TableHead>
                <TableHead className="label h-auto w-[28%] border-b border-border-1 px-3 py-2 text-[10px] font-medium text-text-3">
                  Status
                </TableHead>
                <TableHead className="label h-auto w-[27%] border-b border-border-1 px-3 py-2 text-[10px] font-medium text-text-3">
                  Check-in
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROWS.map((row, i) => {
                const last = i === ROWS.length - 1;
                const border = last ? "" : "border-b border-border-1";
                return (
                  <TableRow key={row.id} className="hover:bg-transparent">
                    <TableCell className={cn("min-w-0 px-3 py-2.5", border)}>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="grid size-6 place-items-center rounded-full text-[10px] font-semibold"
                          style={{
                            background: row.avatarBg,
                            color: row.avatarFg,
                          }}
                          aria-hidden="true"
                        >
                          {row.initials}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium sm:inline">
                            {row.name}
                          </span>{" "}
                          <span className="ml-1 font-mono text-[10px] text-text-3">
                            {row.id}
                          </span>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "hidden px-3 py-2.5 text-text-2 sm:table-cell",
                        border,
                      )}
                    >
                      {row.list}
                    </TableCell>
                    <TableCell className={cn("px-3 py-2.5", border)}>
                      <StatusBadge
                        label={STATUS[row.status].label}
                        tone={STATUS[row.status].tone}
                        variant="outline"
                        className="h-[21px] rounded-full px-2 text-[11px]"
                      />
                    </TableCell>
                    <TableCell className={cn("px-3 py-2.5", border)}>
                      {row.checkedIn ? (
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-status-green-fg">
                          <CheckIcon className="size-3.5" />
                          Checked in
                        </span>
                      ) : (
                        <span className="text-text-4">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* door progress */}
        <div className="flex items-center gap-3 rounded-lg border border-border-1 bg-surface-2 px-3.5 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[11.5px] text-text-2">
              <span>Door check-in progress</span>
              <b className="font-mono font-semibold tracking-tight text-foreground">
                612 / 1,003
              </b>
            </div>
            <Progress
              value={61}
              aria-hidden="true"
              className="mt-2"
              trackClassName="h-2 bg-border-1"
              indicatorClassName="bg-status-green"
            />
          </div>
          <div className="hidden shrink-0 border-l border-border-2 pl-3 text-right sm:block">
            <div className="font-mono text-[15px] font-semibold tracking-tight text-foreground">
              +184
            </div>
            <div className="label text-[9px] text-text-3">last hour</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
