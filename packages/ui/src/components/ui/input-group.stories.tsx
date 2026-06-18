import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchIcon, UserPlusIcon } from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "./input-group";

const meta = {
  title: "UI/Primitives/InputGroup",
  component: InputGroup,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof InputGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SearchWithLeadingIcon: Story = {
  render: () => (
    <InputGroup className="w-80">
      <InputGroupAddon align="inline-start">
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput placeholder="Search attendees" />
    </InputGroup>
  ),
};

export const TrailingButton: Story = {
  render: () => (
    <InputGroup className="w-80">
      <InputGroupInput placeholder="Add attendee email" type="email" />
      <InputGroupAddon align="inline-end">
        <InputGroupButton variant="default" size="sm">
          <UserPlusIcon />
          Invite
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const TrailingText: Story = {
  render: () => (
    <InputGroup className="w-80">
      <InputGroupInput placeholder="0" inputMode="numeric" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>tickets</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const Disabled: Story = {
  render: () => (
    <InputGroup className="w-80">
      <InputGroupAddon align="inline-start">
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput placeholder="Search attendees" disabled />
    </InputGroup>
  ),
};
