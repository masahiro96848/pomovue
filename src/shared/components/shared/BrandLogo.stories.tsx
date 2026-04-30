import type { Meta, StoryObj } from "@storybook/react-vite";

import { BrandLogo } from "./BrandLogo";

const meta = {
  title: "Shared/BrandLogo",
  component: BrandLogo,
  tags: ["autodocs"],
} satisfies Meta<typeof BrandLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SmallSize: Story = {
  args: { size: "sm" },
};

export const MediumSize: Story = {
  args: { size: "md" },
};

export const LargeSize: Story = {
  args: { size: "lg" },
};

export const AsLink: Story = {
  args: { size: "md", asLink: true },
};
