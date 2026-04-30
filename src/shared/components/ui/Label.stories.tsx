import type { Meta, StoryObj } from "@storybook/react-vite";

import { Label } from "./Label";

const meta = {
  title: "UI/Label",
  component: Label,
  tags: ["autodocs"],
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: "ラベル" },
};

export const WithInput: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Label htmlFor="sample-input">メールアドレス</Label>
      <input
        id="sample-input"
        type="email"
        placeholder="example@mail.com"
        className="border-input h-11 rounded-lg border px-3 py-1 text-sm"
      />
    </div>
  ),
};
