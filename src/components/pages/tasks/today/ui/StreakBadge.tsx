import { PiFireBold } from "react-icons/pi";

type Props = {
  currentStreak: number;
};

// カレンダーヘッダーに表示する連続日数バッジ。0 日のときは何も表示しない。
export const StreakBadge = ({ currentStreak }: Props) => {
  if (currentStreak <= 0) return null;

  return (
    <div className="flex items-center gap-1 rounded-lg bg-orange-50 px-2 py-1 text-orange-600">
      <PiFireBold className="size-3.5" />
      <span className="text-xs font-bold tabular-nums">{currentStreak}日</span>
    </div>
  );
};
