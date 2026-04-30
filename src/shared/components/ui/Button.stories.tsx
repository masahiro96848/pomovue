import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./Button";

const meta = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: "ボタン" },
};

export const Outline: Story = {
  args: { children: "アウトライン", variant: "outline" },
};

export const Secondary: Story = {
  args: { children: "セカンダリ", variant: "secondary" },
};

export const Ghost: Story = {
  args: { children: "ゴースト", variant: "ghost" },
};

export const Destructive: Story = {
  args: { children: "削除", variant: "destructive" },
};

export const GhostDestructive: Story = {
  args: { children: "削除", variant: "ghost-destructive" },
};

export const Link: Story = {
  args: { children: "リンク", variant: "link" },
};

export const Small: Story = {
  args: { children: "小さいボタン", size: "sm" },
};

export const Large: Story = {
  args: { children: "大きいボタン", size: "lg" },
};

export const Disabled: Story = {
  args: { children: "無効", disabled: true },
};
