import type { Meta, StoryFn } from "@storybook/react-vite";
import { useState } from "react";

import { Button } from "./Button";
import { Drawer } from "./Drawer";

const meta = {
  title: "UI/Drawer",
  component: Drawer,
  tags: ["autodocs"],
} satisfies Meta<typeof Drawer>;

export default meta;

export const Open: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>ドロワーを開く</Button>
      <Drawer open={open} onClose={() => setOpen(false)} title="ドロワータイトル">
        <p>ドロワーのコンテンツがここに表示されます。</p>
      </Drawer>
    </>
  );
};
