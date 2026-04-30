import type { Meta, StoryFn } from "@storybook/react-vite";
import { useState } from "react";

import { Button } from "./Button";
import { Modal } from "./Modal";

const meta = {
  title: "UI/Modal",
  component: Modal,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof Modal>;

export default meta;

export const Default: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>モーダルを開く</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="モーダルタイトル">
        <p>モーダルのコンテンツがここに表示されます。</p>
      </Modal>
    </>
  );
};

export const WithFooter: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>フッター付きモーダル</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="確認"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              キャンセル
            </Button>
            <Button onClick={() => setOpen(false)}>確認</Button>
          </>
        }
      >
        <p>この操作を実行してよいですか？</p>
      </Modal>
    </>
  );
};

export const SizeSm: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>小サイズ (sm)</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="小さいモーダル" size="sm">
        <p>sm サイズのモーダルです。</p>
      </Modal>
    </>
  );
};

export const SizeLg: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>大サイズ (lg)</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="大きいモーダル" size="lg">
        <p>lg サイズのモーダルです。</p>
      </Modal>
    </>
  );
};
