import type { Meta, StoryObj } from "@storybook/react-vite";

import { Input } from "./Input";

const meta = {
  title: "UI/Input",
  component: Input,
  tags: ["autodocs"],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { placeholder: "テキストを入力" },
};

export const Disabled: Story = {
  args: { placeholder: "無効", disabled: true },
};

export const WithError: Story = {
  args: {
    placeholder: "エラー状態",
    "aria-invalid": true,
    defaultValue: "不正な値",
  },
};
