// Owned preview — Combobox's open list portals out of the grid card; rendered
// open in a sized container so cfg.overrides.Combobox.cardMode "single" captures
// it. Imports resolve to window.RunsheetUI via the story-imports shim.
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "../../packages/ui/src/components/ui/combobox";

const timezones = [
  "Europe/Amsterdam",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export const SingleSelect = () => (
  <div
    style={{
      position: "relative",
      minHeight: 360,
      width: "100%",
      display: "flex",
      justifyContent: "center",
    }}
  >
    <div className="w-72">
      <Combobox
        items={timezones}
        defaultValue="Europe/Amsterdam"
        defaultOpen
        itemToStringLabel={(timezone) => timezone}
        itemToStringValue={(timezone) => timezone}
        isItemEqualToValue={(item, value) => item === value}
      >
        <ComboboxInput placeholder="Search event timezone" />
        <ComboboxContent>
          <ComboboxEmpty>No matching timezones</ComboboxEmpty>
          <ComboboxList>
            {(timezone: string) => (
              <ComboboxItem key={timezone} value={timezone}>
                <span className="min-w-0 flex-1 truncate">{timezone}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  </div>
);
