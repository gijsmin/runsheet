import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import { DataTable } from "@runsheet/ui/data-table";
import { cn } from "@runsheet/ui/lib/utils";
import {
  CalendarIcon,
  FilterIcon,
  ListFilterIcon,
  ShieldIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { MembersListSearch } from "@/modules/workspaces/members/lib/members-list-search";

export const MembersToolbar = ({
  search,
  roles,
  onSearchChange,
}: {
  search: MembersListSearch;
  roles: readonly { id: string; name: string }[];
  onSearchChange: (search: MembersListSearch) => void;
}) => {
  const t = useTranslation();
  const [searchValue, setSearchValue] = useState(search.search);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSearchValue(search.search);
  }, [search.search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (searchValue !== search.search) {
        onSearchChange({ ...search, search: searchValue });
      }
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [onSearchChange, search, search.search, searchValue]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        event.target instanceof HTMLElement &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <DataTable.Toolbar className="gap-2 border-border-1 border-b bg-surface-2 px-5 py-2.5 md:items-center">
      <div className="w-full md:w-[20rem]">
        <DataTable.SearchInput
          ref={searchRef}
          value={searchValue}
          containerClassName="h-9 rounded-lg bg-surface md:h-9 md:rounded-lg"
          className="text-sm"
          placeholder={t("members.list.searchPlaceholder")}
          aria-label={t("members.list.searchLabel")}
          onChange={(event) => setSearchValue(event.currentTarget.value)}
        />
      </div>
      <div className="hidden items-center gap-2 md:flex">
        <FilterControls
          search={search}
          roles={roles}
          onSearchChange={onSearchChange}
        />
      </div>
      <Sheet>
        <SheetTrigger
          render={<Button variant="outline" size="sm" className="md:hidden" />}
        >
          <FilterIcon data-icon="inline-start" aria-hidden="true" />
          {t("members.filters.mobile")}
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-2xl p-0">
          <SheetHeader>
            <SheetTitle>{t("members.filters.mobile")}</SheetTitle>
          </SheetHeader>
          <div className="grid gap-3 p-4">
            <FilterControls
              fullWidth
              search={search}
              roles={roles}
              onSearchChange={onSearchChange}
            />
          </div>
        </SheetContent>
      </Sheet>
    </DataTable.Toolbar>
  );
};

const FilterControls = ({
  fullWidth = false,
  search,
  roles,
  onSearchChange,
}: {
  fullWidth?: boolean | undefined;
  search: MembersListSearch;
  roles: readonly { id: string; name: string }[];
  onSearchChange: (search: MembersListSearch) => void;
}) => {
  const t = useTranslation();
  const selectedRoleName =
    roles.find((role) => role.id === search.roleId)?.name ??
    t("members.filters.all");
  const selectedStatus =
    search.status === "active"
      ? t("members.filters.active")
      : search.status === "pending"
        ? t("members.filters.pending")
        : t("members.filters.all");
  const selectedEventAccess =
    search.eventAccess === "all-events"
      ? t("members.filters.allEvents")
      : search.eventAccess === "specific-events"
        ? t("members.filters.specificEvents")
        : search.eventAccess === "no-event-access"
          ? t("members.filters.noEventAccess")
          : t("members.filters.all");

  return (
    <>
      <FilterSelect
        icon={<ShieldIcon aria-hidden="true" />}
        label={t("members.filters.role")}
        triggerClassName={
          fullWidth ? FILTER_SELECT_FULL_WIDTH_CLASS : undefined
        }
        valueLabel={selectedRoleName}
        value={search.roleId}
        onChange={(value) => onSearchChange({ ...search, roleId: value })}
      >
        <SelectItem value="all">{t("members.filters.allRoles")}</SelectItem>
        {roles.map((role) => (
          <SelectItem key={role.id} value={role.id}>
            {role.name}
          </SelectItem>
        ))}
      </FilterSelect>
      <FilterSelect
        icon={<ListFilterIcon aria-hidden="true" />}
        label={t("members.filters.status")}
        triggerClassName={
          fullWidth ? FILTER_SELECT_FULL_WIDTH_CLASS : undefined
        }
        valueLabel={selectedStatus}
        value={search.status}
        onChange={(value) =>
          onSearchChange({
            ...search,
            status: value as MembersListSearch["status"],
          })
        }
      >
        <SelectItem value="all">{t("members.filters.allStatuses")}</SelectItem>
        <SelectItem value="active">{t("members.filters.active")}</SelectItem>
        <SelectItem value="pending">{t("members.filters.pending")}</SelectItem>
      </FilterSelect>
      <FilterSelect
        icon={<CalendarIcon aria-hidden="true" />}
        label={t("members.filters.eventAccess")}
        triggerClassName={
          fullWidth ? FILTER_SELECT_FULL_WIDTH_CLASS : undefined
        }
        valueLabel={selectedEventAccess}
        value={search.eventAccess}
        onChange={(value) =>
          onSearchChange({
            ...search,
            eventAccess: value as MembersListSearch["eventAccess"],
          })
        }
      >
        <SelectItem value="all">{t("members.filters.allAccess")}</SelectItem>
        <SelectItem value="all-events">
          {t("members.filters.allEvents")}
        </SelectItem>
        <SelectItem value="specific-events">
          {t("members.filters.specificEvents")}
        </SelectItem>
        <SelectItem value="no-event-access">
          {t("members.filters.noEventAccess")}
        </SelectItem>
      </FilterSelect>
    </>
  );
};

const FilterSelect = ({
  icon,
  label,
  triggerClassName,
  valueLabel,
  value,
  children,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  triggerClassName?: string | undefined;
  valueLabel: string;
  value: string;
  children: ReactNode;
  onChange: (value: string) => void;
}) => (
  <Select
    value={value}
    onValueChange={(nextValue) => {
      if (nextValue !== null) onChange(nextValue);
    }}
  >
    <SelectTrigger
      aria-label={`${label}: ${valueLabel}`}
      className={cn(
        "h-9 min-w-0 rounded-lg border-border bg-white px-3 text-sm text-foreground shadow-xs hover:bg-muted focus-visible:ring-brand-soft dark:bg-surface md:w-auto",
        triggerClassName,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center text-text-3 [&_svg]:size-4"
      >
        {icon}
      </span>
      <span className="shrink-0 font-medium">{label}</span>
      <span className="min-w-0 truncate text-text-3">{valueLabel}</span>
    </SelectTrigger>
    <SelectContent align="start">{children}</SelectContent>
  </Select>
);

const FILTER_SELECT_FULL_WIDTH_CLASS =
  "w-full justify-start [&>svg:last-child]:ml-auto";
