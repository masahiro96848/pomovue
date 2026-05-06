import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

import type { PomodoroContextValue } from "@features/pomodoroTimer/context/PomodoroContext";
import { initialState, PomodoroContext } from "@features/pomodoroTimer/context/PomodoroContext";

import { TodayPomodoroProgress } from "./TodayPomodoroProgress";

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
  onSessionComplete: (_callback: () => void) => () => {},
  startBreak: () => {},
  extendBreak: () => {},
  shortenBreak: () => {},
};

const withPomodoroContext: Decorator = (Story) => (
  <PomodoroContext.Provider value={mockPomodoroContext}>
    <Story />
  </PomodoroContext.Provider>
);

const meta = {
  title: "Tasks/TodayPomodoroProgress",
  component: TodayPomodoroProgress,
  tags: ["autodocs"],
  decorators: [withPomodoroContext],
} satisfies Meta<typeof TodayPomodoroProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    todayStr: "2026-04-30",
    estimatedTotal: 4,
  },
};

export const NoEstimate: Story = {
  args: {
    todayStr: "2026-04-30",
    estimatedTotal: 0,
  },
};
