import { useTranslation } from "@runsheet/i18n";
import type { ConditionalAttrs } from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen } from "storybook/test";
import { MOCK_CONDITION_DATA } from "@/modules/templates/editor/__fixtures__/condition-catalog-data";
import { buildConditionCatalog } from "@/modules/templates/editor/registries/template-condition-catalog";
import { ConfigureVisibilityDialog } from "./configure-visibility-dialog";

const Demo = ({ value }: { value?: ConditionalAttrs | undefined }) => {
  const t = useTranslation();
  return (
    <ConfigureVisibilityDialog
      open
      onOpenChange={() => undefined}
      sectionTitle="Travel & access"
      value={value}
      conditionCatalog={buildConditionCatalog(
        "briefing_page",
        MOCK_CONDITION_DATA,
        t,
      )}
      onSave={() => undefined}
    />
  );
};

const meta = {
  title: "Templates/Editor/ConfigureVisibilityDialog",
  component: Demo,
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: {},
  play: async () => {
    // The dialog renders in a portal (document body), so query via screen.
    await expect(
      await screen.findByText("Custom visibility"),
    ).toBeInTheDocument();
    await expect(screen.getByText("Hide if these match")).toBeInTheDocument();
    await expect(
      screen.getByText('Choose exactly who should see "Travel & access".'),
    ).toBeInTheDocument();
  },
};

export const WithCondition: Story = {
  args: {
    value: {
      version: 1,
      mode: "show",
      logic: "all",
      conditions: [
        {
          source: "attendee",
          field: "status",
          operator: "equals",
          value: { kind: "enum", value: "APPROVED" },
        },
      ],
    },
  },
  play: async () => {
    await expect(
      await screen.findByText("Custom visibility"),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("button", { name: "Save visibility" }),
    ).toBeEnabled();
  },
};
