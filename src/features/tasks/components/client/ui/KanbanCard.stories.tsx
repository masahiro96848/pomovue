import { DndContext } from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

import type { PomodoroContextValue } from "@features/pomodoroTimer/context/PomodoroContext";
import {
  initialState,
  POMODORO_STATUS,
  PomodoroContext,
} from "@features/pomodoroTimer/context/PomodoroContext";

import {
  mockTask,
  mockTaskDone,
  mockTaskNoGoal,
} from "../../../../../../.storybook/fixtures/kanban";
import { KanbanCard } from "./KanbanCard";

const mockPomodoroContext: PomodoroContextValue = {
  state: initialState,
  isPaused: false,
  showCompletionModal: false,
  isLiveCompletion: false,
  showInterruptionModal: false,
  interruptedMinutes: 0,
  todayPomodoroCount: 0,
  startPomodoro: () => {},
  pausePomodoro: () => {},
  resumePomodoro: () => {},
  skipBreak: () => {},
  stopPomodoro: () => {},
  completeSession: () => {},
  dismissCompletionModal: () => {},
  confirmInterruption: () => {},
  dismissInterruptionModal: () => {},
  onSessionComplete: () => () => {},
  startBreak: () => {},
  extendBreak: () => {},
  shortenBreak: () => {},
};

const withProviders: Decorator = (Story) => (
  <PomodoroContext.Provider value={mockPomodoroContext}>
    <DndContext>
      <SortableContext items={[mockTask.id, mockTaskDone.id, mockTaskNoGoal.id]}>
        <div className="w-72">
          <Story />
        </div>
      </SortableContext>
    </DndContext>
  </PomodoroContext.Provider>
);

const meta = {
  title: "Tasks/KanbanCard",
  component: KanbanCard,
  tags: ["autodocs"],
  decorators: [withProviders],
} satisfies Meta<typeof KanbanCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    task: mockTask,
    onEdit: () => {},
    onToggleStatus: () => {},
  },
};

export const Done: Story = {
  args: {
    task: mockTaskDone,
    onEdit: () => {},
    onToggleStatus: () => {},
  },
};

export const NoGoal: Story = {
  args: {
    task: mockTaskNoGoal,
    onEdit: () => {},
    onToggleStatus: () => {},
  },
};

export const Compact: Story = {
  args: {
    task: mockTask,
    compact: true,
    onEdit: () => {},
    onToggleStatus: () => {},
  },
};

export const ActivePomodoro: Story = {
  decorators: [
    (Story) => (
      <PomodoroContext.Provider
        value={{
          ...mockPomodoroContext,
          state: {
            ...initialState,
            status: POMODORO_STATUS.WORKING,
            taskId: mockTask.id,
            taskTitle: mockTask.title,
          },
        }}
      >
        <DndContext>
          <SortableContext items={[mockTask.id]}>
            <div className="w-72">
              <Story />
            </div>
          </SortableContext>
        </DndContext>
      </PomodoroContext.Provider>
    ),
  ],
  args: {
    task: mockTask,
    onEdit: () => {},
    onToggleStatus: () => {},
  },
};
