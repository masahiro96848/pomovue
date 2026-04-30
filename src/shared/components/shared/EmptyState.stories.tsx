import type { Meta, StoryObj } from "@storybook/react-vite";

import { EmptyState } from "./EmptyState";

const meta = {
  title: "Shared/EmptyState",
  component: EmptyState,
  tags: ["autodocs"],
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithCta: Story = {
  args: {
    icon: <span>📋</span>,
    title: "タスクがありません",
    description: "新しいタスクを追加して、作業を管理しましょう。",
    action: {
      label: "+ タスクを追加",
      onClick: () => {},
    },
  },
};

export const WithoutCta: Story = {
  args: {
    icon: <span>📋</span>,
    title: "タスクがありません",
    description: "タスクが追加されるとここに表示されます。",
  },
};
