import type { Meta, StoryFn } from "@storybook/react-vite";
import { useState } from "react";

import type { Goal } from "@features/goals/list/types/goal";

import { TaskFormModal } from "./TaskFormModal";

const meta = {
  title: "Tasks/TaskFormModal",
  component: TaskFormModal,
  tags: ["autodocs"],
} satisfies Meta<typeof TaskFormModal>;

export default meta;

const mockGoals: Goal[] = [
  {
    id: "goal-1",
    name: "UI改善",
    description: null,
    color: "#6366f1",
    status: "active",
    startDate: null,
    endDate: null,
    createdAt: "2026-04-01T00:00:00Z",
    updatedAt: "2026-04-01T00:00:00Z",
  },
  {
    id: "goal-2",
    name: "ドキュメント整備",
    description: null,
    color: "#22c55e",
    status: "active",
    startDate: null,
    endDate: null,
    createdAt: "2026-04-01T00:00:00Z",
    updatedAt: "2026-04-01T00:00:00Z",
  },
];

export const CreateTask: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(true);
  return (
    <TaskFormModal
      open={open}
      onClose={() => setOpen(false)}
      onSubmit={async () => {}}
      goals={mockGoals}
    />
  );
};

export const CreateTaskWithDate: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(true);
  return (
    <TaskFormModal
      open={open}
      onClose={() => setOpen(false)}
      onSubmit={async () => {}}
      goals={mockGoals}
      defaultScheduledDate="2026-04-30"
    />
  );
};

export const NoGoals: StoryFn = () => {
  const [open, setOpen] = useState<boolean>(true);
  return (
    <TaskFormModal
      open={open}
      onClose={() => setOpen(false)}
      onSubmit={async () => {}}
      goals={[]}
    />
  );
};
