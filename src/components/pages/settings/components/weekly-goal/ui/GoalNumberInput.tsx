import { Button } from "@shared/components/ui/Button";
import { Input } from "@shared/components/ui/Input";

export const WEEKLY_POMODORO_GOAL_MIN = 1;
export const WEEKLY_POMODORO_GOAL_MAX = 50;

const clamp = (n: number): number =>
  Math.max(WEEKLY_POMODORO_GOAL_MIN, Math.min(WEEKLY_POMODORO_GOAL_MAX, n));

type Props = {
  value: number;
  onChange: (next: number) => void;
};

export const GoalNumberInput = ({ value, onChange }: Props) => {
  const handleDecrement = (): void => onChange(clamp(value - 1));
  const handleIncrement = (): void => onChange(clamp(value + 1));

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const raw = Number.parseInt(e.target.value, 10);
    if (Number.isNaN(raw)) return;
    onChange(clamp(raw));
  };

  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="outline"
        onClick={handleDecrement}
        disabled={value <= WEEKLY_POMODORO_GOAL_MIN}
        aria-label="目標を減らす"
        className="size-10 rounded-full p-0 text-lg"
      >
        −
      </Button>
      <Input
        type="number"
        min={WEEKLY_POMODORO_GOAL_MIN}
        max={WEEKLY_POMODORO_GOAL_MAX}
        value={value}
        onChange={handleInputChange}
        className="w-20 text-center text-lg font-bold tabular-nums"
        aria-label="週間目標ポモドーロ数"
      />
      <span className="text-muted-foreground text-sm">回 / 週</span>
      <Button
        type="button"
        variant="outline"
        onClick={handleIncrement}
        disabled={value >= WEEKLY_POMODORO_GOAL_MAX}
        aria-label="目標を増やす"
        className="size-10 rounded-full p-0 text-lg"
      >
        +
      </Button>
    </div>
  );
};
