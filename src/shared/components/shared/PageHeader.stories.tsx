import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@shared/components/ui/Button";

import { PageHeader } from "./PageHeader";

const meta = {
  title: "Shared/PageHeader",
  component: PageHeader,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TitleOnly: Story = {
  args: {
    englishLabel: "TASKS",
    title: "タスク管理",
  },
};

export const WithDescription: Story = {
  args: {
    englishLabel: "GOALS",
    title: "ゴール一覧",
    description: "達成したい目標を管理しましょう。",
  },
};

export const WithAction: Story = {
  args: {
    englishLabel: "TASKS",
    title: "タスク管理",
    action: <Button>+ タスクを追加</Button>,
  },
};
