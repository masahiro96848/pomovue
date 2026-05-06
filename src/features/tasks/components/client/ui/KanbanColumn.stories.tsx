import { DndContext } from "@dnd-kit/core";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

import type { PomodoroContextValue } from "@features/pomodoroTimer/context/PomodoroContext";
import { initialState, PomodoroContext } from "@features/pomodoroTimer/context/PomodoroContext";

import { mockTaskDone, mockTasks } from "../../../../../../.storybook/fixtures/kanban";
import { COLUMN_ID } from "../../../constants/column";
import { KanbanColumn } from "./KanbanColumn";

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
      <div className="w-72">
        <Story />
      </div>
    </DndContext>
  </PomodoroContext.Provider>
);

const meta = {
  title: "Tasks/KanbanColumn",
  component: KanbanColumn,
  tags: ["autodocs"],
  decorators: [withProviders],
} satisfies Meta<typeof KanbanColumn>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Today: Story = {
  args: {
    id: COLUMN_ID.TODAY,
    label: "今日",
    tasks: mockTasks,
    isToday: true,
    isDragging: false,
    isOverColumn: false,
    onTaskClick: () => {},
    onAddTask: () => {},
    onToggleTaskStatus: () => {},
  },
};

export const Empty: Story = {
  args: {
    id: COLUMN_ID.TODAY,
    label: "今日",
    tasks: [],
    isToday: true,
    isDragging: false,
    isOverColumn: false,
    onTaskClick: () => {},
    onAddTask: () => {},
    onToggleTaskStatus: () => {},
  },
};

export const Done: Story = {
  args: {
    id: COLUMN_ID.DONE,
    label: "完了",
    tasks: [mockTaskDone],
    isToday: false,
    isDragging: false,
    isOverColumn: false,
    onTaskClick: () => {},
    onAddTask: () => {},
    onToggleTaskStatus: () => {},
  },
};

export const Unassigned: Story = {
  args: {
    id: COLUMN_ID.UNASSIGNED,
    label: "未割当",
    tasks: mockTasks,
    isToday: false,
    isDragging: false,
    isOverColumn: false,
    onTaskClick: () => {},
    onAddTask: () => {},
    onToggleTaskStatus: () => {},
  },
};
