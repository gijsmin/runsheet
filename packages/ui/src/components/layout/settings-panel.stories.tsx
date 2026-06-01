import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import {
  SettingsInlineStatus,
  SettingsPanel,
  SettingsPanelDescription,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
  SettingsPanelTitle,
} from "./settings-panel";

const onSave = fn();
const onToggle = fn();

const meta = {
  title: "UI/Layout/SettingsPanel",
  component: SettingsPanel,
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(46rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SettingsPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <SettingsPanel {...args}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Workspace settings</SettingsPanelTitle>
        <SettingsPanelDescription>
          Manage the defaults used for new events and team operations.
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelGroup>
        <SettingsPanelRow>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel htmlFor="workspace-name">
              Workspace name
            </SettingsPanelRowLabel>
            <SettingsPanelRowDescription>
              This name is visible to every workspace member.
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl>
            <Input id="workspace-name" defaultValue="Northstar Events" />
          </SettingsPanelRowControl>
        </SettingsPanelRow>
        <SettingsPanelRow>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel>Member invitations</SettingsPanelRowLabel>
            <SettingsPanelRowDescription>
              Allow managers to invite people without owner review.
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl className="flex md:justify-end">
            <Switch
              aria-label="Allow manager invitations"
              defaultChecked
              onCheckedChange={onToggle}
            />
          </SettingsPanelRowControl>
        </SettingsPanelRow>
      </SettingsPanelGroup>
    </SettingsPanel>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("switch", { name: "Allow manager invitations" }),
    );

    await expect(onToggle).toHaveBeenCalled();
  },
};

export const WithInlineStatus: Story = {
  render: (args) => (
    <SettingsPanel {...args}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Autosaving row</SettingsPanelTitle>
      </SettingsPanelHeader>
      <SettingsPanelGroup>
        <SettingsPanelRow>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel htmlFor="timezone">
              Default timezone
            </SettingsPanelRowLabel>
            <SettingsPanelRowDescription>
              Used for scheduling new event dates.
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl
            status={
              <SettingsInlineStatus status="saving">
                Saving
              </SettingsInlineStatus>
            }
          >
            <Input id="timezone" defaultValue="Europe/Amsterdam" />
          </SettingsPanelRowControl>
        </SettingsPanelRow>
      </SettingsPanelGroup>
    </SettingsPanel>
  ),
};

export const DangerZone: Story = {
  render: (args) => (
    <SettingsPanel {...args}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Danger zone</SettingsPanelTitle>
        <SettingsPanelDescription>
          Destructive settings use the same row rhythm with stronger borders.
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelGroup variant="danger">
        <SettingsPanelRow>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel>Deactivate workspace</SettingsPanelRowLabel>
            <SettingsPanelRowDescription>
              Members lose access until an owner reactivates the workspace.
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl className="flex md:justify-end">
            <Button type="button" variant="destructive" onClick={onSave}>
              Deactivate
            </Button>
          </SettingsPanelRowControl>
        </SettingsPanelRow>
      </SettingsPanelGroup>
    </SettingsPanel>
  ),
};

export const ControlFirstOnMobile: Story = {
  render: (args) => (
    <SettingsPanel {...args}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Mobile ordering</SettingsPanelTitle>
      </SettingsPanelHeader>
      <SettingsPanelGroup>
        <SettingsPanelRow controlFirstOnMobile>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel>Billing status</SettingsPanelRowLabel>
            <SettingsPanelRowDescription>
              The control moves above copy on narrow screens.
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl>
            <Badge variant="secondary">Active plan</Badge>
          </SettingsPanelRowControl>
        </SettingsPanelRow>
      </SettingsPanelGroup>
    </SettingsPanel>
  ),
};

export const LongContent: Story = {
  render: (args) => (
    <SettingsPanel {...args}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>
          International accreditation and guest operations
        </SettingsPanelTitle>
        <SettingsPanelDescription>
          Dense copy should wrap without crowding the control column or clipping
          row borders in constrained settings pages.
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelGroup>
        <SettingsPanelRow>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel htmlFor="long-setting">
              Public-facing event operations label
            </SettingsPanelRowLabel>
            <SettingsPanelRowDescription>
              Used in exports, partner reports, attendee messaging, and all
              downstream accreditation workflows.
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl>
            <Input
              id="long-setting"
              defaultValue="International Partner Accreditation Desk"
            />
          </SettingsPanelRowControl>
        </SettingsPanelRow>
      </SettingsPanelGroup>
    </SettingsPanel>
  ),
};
