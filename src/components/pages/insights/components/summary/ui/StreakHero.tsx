import { PiFireBold, PiTrophyBold } from "react-icons/pi";

const getCheerMessage = (totalPomodoros: number): string => {
  if (totalPomodoros >= 100) return "🎊 100回突破！もう立派なポモドーロマスターです！";
  if (totalPomodoros >= 90) return "✨ あと少しで100回！伝説の域に到達します！";
  if (totalPomodoros >= 80) return "🚀 80回達成！集中力が完全に習慣化していますね！";
  if (totalPomodoros >= 70) return "💪 70回突破！あなたの集中力は本物です！";
  if (totalPomodoros >= 60) return "🌟 60回達成！着実に積み上がっています！";
  if (totalPomodoros >= 50) return "🎯 50回の大台！ここまで来たら止まれない！";
  if (totalPomodoros >= 40) return "🔥 40回突破！集中の波に乗っていますね！";
  if (totalPomodoros >= 30) return "⚡ 30回達成！いい調子で続いています！";
  if (totalPomodoros >= 20) return "🌱 20回突破！集中の習慣が芽生えてきました！";
  if (totalPomodoros >= 10) return "👏 10回達成！最初の一歩を踏み出しました！";
  return "🍅 さあ、最初のポモドーロを始めましょう！";
};

type Props = {
  currentStreak: number;
  longestStreak: number;
  totalPomodoros: number;
};

export const StreakHero = ({ currentStreak, longestStreak, totalPomodoros }: Props) => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 p-6 shadow-lg shadow-orange-500/20 sm:p-8">
      <div className="absolute -top-8 -right-8 size-32 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-6 -left-6 size-24 rounded-full bg-white/10 blur-xl" />
      <div className="relative flex flex-col gap-5">
        <div className="grid grid-cols-2">
          {/* 日連続 */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm sm:size-14 md:size-20">
              <PiFireBold className="size-6 text-white sm:size-7 md:size-11" />
            </div>
            <div>
              <p className="text-3xl leading-none font-extrabold text-white tabular-nums sm:text-4xl md:text-6xl">
                {currentStreak}
              </p>
              <p className="mt-1 text-sm font-bold text-white sm:mt-1.5 sm:text-base md:mt-2 md:text-xl">
                日連続
              </p>
            </div>
          </div>
          {/* 最長記録 */}
          <div className="flex items-center gap-3 border-l border-white/20 pl-5 sm:gap-4 sm:pl-8 md:pl-10">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm sm:size-14 md:size-20">
              <PiTrophyBold className="size-6 text-white sm:size-7 md:size-11" />
            </div>
            <div>
              <p className="text-3xl leading-none font-extrabold text-white tabular-nums sm:text-4xl md:text-6xl">
                {longestStreak}
              </p>
              <p className="mt-1 text-sm font-bold text-white sm:mt-1.5 sm:text-base md:mt-2 md:text-xl">
                最長記録
              </p>
            </div>
          </div>
        </div>
        {/* 応援メッセージ */}
        <div className="rounded-xl bg-white/20 px-4 py-3 backdrop-blur-sm">
          <p className="text-sm font-bold text-white sm:text-base">
            {getCheerMessage(totalPomodoros)}
          </p>
        </div>
      </div>
    </div>
  );
};
