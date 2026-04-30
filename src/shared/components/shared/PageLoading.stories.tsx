import type { Meta, StoryObj } from "@storybook/react-vite";

import { PageLoading } from "./PageLoading";

const meta = {
  title: "Shared/PageLoading",
  component: PageLoading,
  tags: ["autodocs"],
} satisfies Meta<typeof PageLoading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
