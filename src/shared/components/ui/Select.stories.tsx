import type { Meta, StoryFn } from "@storybook/react-vite";
import { useState } from "react";

import { Select } from "./Select";

const meta = {
  title: "UI/Select",
  component: Select,
  tags: ["autodocs"],
} satisfies Meta<typeof Select>;

export default meta;

const OPTIONS = [
  { value: "low", label: "低" },
  { value: "medium", label: "中" },
  { value: "high", label: "高" },
];

export const Default: StoryFn = () => {
  const [value, setValue] = useState<string>("");
  return (
    <div className="w-48">
      <Select value={value} onChange={setValue} options={OPTIONS} placeholder="優先度を選択" />
    </div>
  );
};

export const WithValue: StoryFn = () => {
  const [value, setValue] = useState<string>("medium");
  return (
    <div className="w-48">
      <Select value={value} onChange={setValue} options={OPTIONS} placeholder="優先度を選択" />
    </div>
  );
};
