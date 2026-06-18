import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "./combobox";

const meta = {
  title: "UI/Primitives/Combobox",
  component: Combobox,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Combobox>;

export default meta;

type Story = StoryObj<typeof meta>;

const timezones = [
  "Europe/Amsterdam",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export const SingleSelect: Story = {
  render: () => (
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
  ),
};
