import type { Meta, StoryObj } from "@storybook/react-vite";
import { type CSSProperties, useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { InlineEditableValue } from "./inline-editable-value";

const validateText = (draft: string) => {
  const value = draft.trim();
  return value
    ? ({ ok: true, value } as const)
    : ({ ok: false, errorKey: "errors.invalidRequest" } as const);
};

const validateEmail = (draft: string) => {
  const value = draft.trim();
  if (!value) return { ok: true, value: null } as const;
  return value.includes("@")
    ? ({ ok: true, value } as const)
    : ({ ok: false, errorKey: "errors.invalidRequest" } as const);
};

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const StatefulText = ({
  initialValue = "Ada Lovelace",
  multiline = false,
  type = "text",
  disabled = false,
  matchPreviewWidth = false,
  minWidth,
  editControlClassName = "w-72 max-w-full",
  commit = async () => undefined,
}: {
  initialValue?: string | null | undefined;
  multiline?: boolean | undefined;
  type?: string | undefined;
  disabled?: boolean | undefined;
  matchPreviewWidth?: boolean | undefined;
  minWidth?: CSSProperties["minWidth"] | undefined;
  editControlClassName?: string | undefined;
  commit?: (value: string | null) => Promise<unknown>;
}) => {
  const [value, setValue] = useState<string | null>(initialValue ?? null);
  return (
    <InlineEditableValue
      value={value}
      ariaLabel={
        type === "email"
          ? "Edit contact email"
          : multiline
            ? "Edit internal note"
            : "Edit display name"
      }
      placeholder={type === "email" ? "Add email" : "Add value"}
      type={type}
      multiline={multiline}
      disabled={disabled}
      matchPreviewWidth={matchPreviewWidth}
      minWidth={minWidth}
      pendingLabel="Saving..."
      validate={type === "email" ? validateEmail : validateText}
      commit={async (next) => {
        await commit(next);
        setValue(next);
      }}
      previewClassName="px-2 py-1 text-sm hover:bg-hover"
      editControlClassName={editControlClassName}
      inputClassName="w-full"
    />
  );
};

const meta = {
  title: "Dashboard/Inline Edit/InlineEditableValue",
  component: InlineEditableValue,
  args: {
    value: "Ada Lovelace",
    placeholder: "Add value",
    ariaLabel: "Edit value",
    validate: validateText,
    commit: async () => undefined,
  },
  parameters: {
    layout: "centered",
    app: {},
  },
  decorators: [
    (Story) => (
      <div className="w-80 rounded-lg border border-border bg-surface p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InlineEditableValue>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Text: Story = {
  render: () => <StatefulText />,
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit display name" }),
    );
    const input = canvas.getByLabelText("Edit display name");
    await userEvent.clear(input);
    await userEvent.type(input, "Grace Hopper{enter}");
    await waitFor(async () => {
      await expect(canvas.getByText("Grace Hopper")).toBeVisible();
    });
  },
};

export const Email: Story = {
  render: () => <StatefulText initialValue="ada@example.com" type="email" />,
};

export const MinWidth: Story = {
  render: () => (
    <StatefulText
      initialValue="G"
      matchPreviewWidth
      minWidth="10rem"
      editControlClassName="inline-flex max-w-full"
    />
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Edit display name" });
    await expect(trigger.getBoundingClientRect().width).toBeGreaterThan(150);
    await userEvent.click(trigger);
    const input = canvas.getByLabelText("Edit display name");
    await expect(input.getBoundingClientRect().width).toBeGreaterThan(150);
  },
};

export const AutoGrow: Story = {
  render: () => (
    <StatefulText
      initialValue="Al"
      matchPreviewWidth
      minWidth="3rem"
      editControlClassName="inline-flex max-w-full"
    />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit display name" }),
    );
    const input = canvas.getByLabelText("Edit display name");
    const startWidth = input.getBoundingClientRect().width;
    // Typing grows the field to fit its content (CSS field-sizing).
    await userEvent.type(input, "exandria Featherington Smythe");
    await waitFor(async () => {
      await expect(input.getBoundingClientRect().width).toBeGreaterThan(
        startWidth,
      );
    });
    const grownWidth = input.getBoundingClientRect().width;
    // Clearing shrinks it back down, but never below the configured minimum.
    await userEvent.clear(input);
    await waitFor(async () => {
      await expect(input.getBoundingClientRect().width).toBeLessThan(
        grownWidth,
      );
    });
    await expect(input.getBoundingClientRect().width).toBeGreaterThanOrEqual(
      40,
    );
  },
};

export const Textarea: Story = {
  render: () => (
    <StatefulText
      initialValue="Prefers email for schedule changes."
      multiline
    />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit internal note" }),
    );
    const textarea = canvas.getByLabelText("Edit internal note");
    await userEvent.type(textarea, "{Control>}{Enter}{/Control}");
    await expect(canvas.getByText(/Prefers email/)).toBeVisible();
  },
};

export const AsyncSave: Story = {
  render: () => <StatefulText commit={async () => wait(80)} />,
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit display name" }),
    );
    const input = canvas.getByLabelText("Edit display name");
    await userEvent.clear(input);
    await userEvent.type(input, "Katherine Johnson{enter}");
    const status = canvas.getByRole("status", { name: "Saving..." });
    await expect(status).toBeVisible();
    const inputBox = input.getBoundingClientRect();
    const statusBox = status.getBoundingClientRect();
    await expect(statusBox.right <= inputBox.right + 1).toBe(true);
    await expect(statusBox.left >= inputBox.right - 32).toBe(true);
    await waitFor(async () => {
      await expect(canvas.getByText("Katherine Johnson")).toBeVisible();
    });
  },
};

export const FailedSave: Story = {
  render: () => (
    <StatefulText
      commit={fn(async () => {
        throw new globalThis.Error("Save failed");
      })}
    />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit display name" }),
    );
    const input = canvas.getByLabelText("Edit display name");
    await userEvent.clear(input);
    await userEvent.type(input, "Broken Save{enter}");
    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
};

export const Disabled: Story = {
  render: () => <StatefulText disabled />,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Edit display name" }),
    ).toBeDisabled();
  },
};
