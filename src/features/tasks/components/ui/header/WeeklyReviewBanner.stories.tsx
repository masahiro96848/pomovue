import type { Meta, StoryObj } from "@storybook/react-vite";

import { WeeklyReviewBanner } from "./WeeklyReviewBanner";

const meta = {
  title: "Tasks/WeeklyReviewBanner",
  component: WeeklyReviewBanner,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof WeeklyReviewBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Hidden: Story = {
  args: {
    bannerState: "hidden",
    remainingPomodoros: 0,
    remainingActiveDays: 0,
    reviewId: "review-1",
    onDismiss: () => {},
  },
};

export const Progress: Story = {
  args: {
    bannerState: "progress",
    remainingPomodoros: 2,
    remainingActiveDays: 1,
    reviewId: "review-1",
    onDismiss: () => {},
  },
};

export const ProgressPomodorosOnly: Story = {
  args: {
    bannerState: "progress",
    remainingPomodoros: 3,
    remainingActiveDays: 0,
    reviewId: "review-1",
    onDismiss: () => {},
  },
};

export const Ready: Story = {
  args: {
    bannerState: "ready",
    remainingPomodoros: 0,
    remainingActiveDays: 0,
    reviewId: "review-1",
    onDismiss: () => {},
  },
};
