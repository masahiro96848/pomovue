import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  TodayPomodoroProgressView,
  type TodayPomodoroProgressViewProps,
} from "./TodayPomodoroProgress";

const meta = {
  title: "Tasks/TodayPomodoroProgress",
  component: TodayPomodoroProgressView,
  tags: ["autodocs"],
} satisfies Meta<TodayPomodoroProgressViewProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    completedCount: 3,
    totalMinutes: 75,
  },
};

export const Zero: Story = {
  args: {
    completedCount: 0,
    totalMinutes: 0,
  },
};

export const LargeNumbers: Story = {
  args: {
    completedCount: 1000,
    totalMinutes: 634,
  },
};

export const LongDuration: Story = {
  args: {
    completedCount: 8,
    totalMinutes: 200,
  },
};
