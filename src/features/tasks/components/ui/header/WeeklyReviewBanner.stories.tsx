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
    isVisible: false,
    onDismiss: () => {},
  },
};

export const Visible: Story = {
  args: {
    isVisible: true,
    onDismiss: () => {},
  },
};
