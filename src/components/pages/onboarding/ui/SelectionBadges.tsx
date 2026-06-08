import { LEARNING_TIME_OPTIONS } from "../constants";

import type { LearningTimeKey } from "../constants";

type Props = {
  learningTime?: LearningTimeKey | null;
  weeklyGoal?: number | null;
};

// 「ここまで何を選んだか」を上部に表示するバッジ。
// 設定されているものだけ表示する（どちらも null の場合は何も描画しない）。
export const SelectionBadges = ({ learningTime, weeklyGoal }: Props) => {
  const timeOption = learningTime
    ? LEARNING_TIME_OPTIONS.find((option) => option.key === learningTime)
    : null;

  if (!timeOption && !weeklyGoal) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {timeOption && (
        <span className="bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold">
          <span className="text-base">{timeOption.emoji}</span>
          <span>{timeOption.label}</span>
        </span>
      )}
      {weeklyGoal && (
        <span className="bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold">
          <span className="text-base">🎯</span>
          <span>週 {weeklyGoal} ポモドーロ</span>
        </span>
      )}
    </div>
  );
};
