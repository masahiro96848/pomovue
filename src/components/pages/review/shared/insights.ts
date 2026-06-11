import { formatMinutes } from "@shared/lib/date";
import { FALLBACK_WEEKLY_GOAL } from "@shared/lib/radar";

import type { components } from "@external/api-client/generated/types";
import type { GrowthRadarAxisKey } from "@shared/lib/radar";

type WeekSummary = components["schemas"]["WeekSummary"];
type WeekStats = components["schemas"]["WeekStats"];

const TIME_OF_DAY_LABELS: Record<string, string> = {
  morning: "朝",
  afternoon: "昼",
  evening: "夜",
  night: "深夜",
};

const INTERRUPTION_REASON_LABELS: Record<string, string> = {
  external: "割り込み",
  self: "自己中断",
  meeting: "会議",
  other: "その他",
};

const formatSignedCount = (diff: number): string => `${diff > 0 ? "+" : "−"}${Math.abs(diff)}`;

const buildDiffSegments = (diffMinutes: number): HeadlineSegment[] => {
  if (diffMinutes === 0) return [plain("集中時間は先週と同じでした。")];
  if (diffMinutes > 0) {
    return [
      plain("集中時間は先週より "),
      strong(`${formatMinutes(diffMinutes)} 増えました`),
      plain("。"),
    ];
  }
  return [
    plain("集中時間は先週より "),
    strong(`${formatMinutes(Math.abs(diffMinutes))} 減りました`),
    plain("。"),
  ];
};

// ヘッドラインの強調表示用セグメント（emphasized = ブランド色 + 大きめ表示）
export type HeadlineSegment = { text: string; emphasized: boolean };

const plain = (text: string): HeadlineSegment => ({ text, emphasized: false });
const strong = (text: string): HeadlineSegment => ({ text, emphasized: true });

/** ヘッドライン文（敬語）: 前週差分 + 最多曜日からテンプレ生成（LLM 不要）。強調部分をセグメントで返す */
export const generateHeadline = (
  summary: WeekSummary,
  prevWeekSummary: WeekSummary | null,
  byDayOfWeek: WeekStats["byDayOfWeek"],
): HeadlineSegment[] => {
  if (summary.pomodoroCount === 0) {
    return [plain("今週は集中の記録がありませんでした。来週の計画から再スタートしましょう。")];
  }
  if (!prevWeekSummary) {
    return [
      plain("合計 "),
      strong(formatMinutes(summary.totalMinutes)),
      plain(" 集中した一週間でした。最初の記録、おつかれさまでした。"),
    ];
  }

  const diff = summary.totalMinutes - prevWeekSummary.totalMinutes;
  const peak = byDayOfWeek.reduce(
    (best, entry) => (entry.count > best.count ? entry : best),
    byDayOfWeek[0] ?? { day: "", count: 0 },
  );
  const peakSegments: HeadlineSegment[] =
    peak.count > 0 ? [strong(`${peak.day}曜日`), plain("が最も集中できた一週間でした。")] : [];

  return [...buildDiffSegments(diff), ...peakSegments];
};

/** hero 右カラム「今週の読み解き」: 軸別 5 行のテンプレ生成 */
export const generateAxisInsights = (
  summary: WeekSummary,
  stats: WeekStats,
  weeklyPomodoroGoal: number | null,
  prevWeekSummary: WeekSummary | null,
): Record<GrowthRadarAxisKey, string> => ({
  focusVolume: buildFocusVolumeNote(summary, weeklyPomodoroGoal, prevWeekSummary),
  consistency: buildConsistencyNote(summary, stats.byDayOfWeek),
  focusQuality: buildFocusQualityNote(stats.byFocusLevel, stats.byTimeOfDay),
  stability: buildStabilityNote(stats.interruptionStats),
  goalAlignment: buildGoalAlignmentNote(stats.byGoal),
});

const buildFocusVolumeNote = (
  summary: WeekSummary,
  weeklyPomodoroGoal: number | null,
  prevWeekSummary: WeekSummary | null,
): string => {
  const goal = weeklyPomodoroGoal ?? FALLBACK_WEEKLY_GOAL;
  const base =
    summary.pomodoroCount >= goal
      ? `完了 ${summary.pomodoroCount} ポモで週間目標（${goal}）を達成`
      : `完了 ${summary.pomodoroCount} ポモ。週間目標（${goal}）まで残り ${goal - summary.pomodoroCount}`;
  if (!prevWeekSummary) return base;
  const diff = summary.pomodoroCount - prevWeekSummary.pomodoroCount;
  if (diff === 0) return `${base}。先週と同じペース`;
  return `${base}。先週より ${formatSignedCount(diff)}`;
};

const buildConsistencyNote = (
  summary: WeekSummary,
  byDayOfWeek: WeekStats["byDayOfWeek"],
): string => {
  if (summary.activeDays >= 7) return "7/7 日稼働。休まず継続できた一週間";
  const blankDays = byDayOfWeek.filter((entry) => entry.count === 0).map((entry) => entry.day);
  const base = `${summary.activeDays}/7 日稼働`;
  if (blankDays.length === 0 || blankDays.length > 3) return base;
  return `${base}。空白は${blankDays.join("・")}曜`;
};

const buildFocusQualityNote = (
  byFocusLevel: WeekStats["byFocusLevel"],
  byTimeOfDay: WeekStats["byTimeOfDay"],
): string => {
  const totalCount = byFocusLevel.reduce((total, entry) => total + entry.count, 0);
  if (totalCount === 0) return "集中の記録がない週";
  const highPercentage = byFocusLevel.find((entry) => entry.level === "high")?.percentage ?? 0;
  const golden = byTimeOfDay.reduce(
    (best, entry) => (entry.count > best.count ? entry : best),
    byTimeOfDay[0] ?? { slot: "", count: 0, percentage: 0 },
  );
  const goldenLabel =
    golden.count > 0 ? `。ゴールデンタイムは${TIME_OF_DAY_LABELS[golden.slot] ?? golden.slot}` : "";
  return `high が ${highPercentage}%${goldenLabel}`;
};

const buildStabilityNote = (interruptionStats: WeekStats["interruptionStats"]): string => {
  const sessionCount = interruptionStats.completedCount + interruptionStats.interruptedCount;
  if (sessionCount === 0) return "セッションの記録がない週";
  if (interruptionStats.interruptedCount === 0) return "中断ゼロでやり切った";
  const reasons = interruptionStats.byReason
    .slice(0, 2)
    .map((entry) => `${INTERRUPTION_REASON_LABELS[entry.reason] ?? entry.reason} ${entry.count}`)
    .join("・");
  const reasonLabel = reasons ? `（${reasons}）` : "";
  return `中断は ${interruptionStats.interruptedCount} 件${reasonLabel}`;
};

const buildGoalAlignmentNote = (byGoal: WeekStats["byGoal"]): string => {
  const totalPomodoros = byGoal.reduce((total, entry) => total + entry.pomodoroCount, 0);
  if (totalPomodoros === 0) return "ポモの記録がない週";
  const ungrouped = byGoal
    .filter((entry) => entry.goalName === "未分類" && entry.goalColor === null)
    .reduce((total, entry) => total + entry.pomodoroCount, 0);
  const linked = totalPomodoros - ungrouped;
  const ungroupedLabel = ungrouped > 0 ? `（未分類 ${ungrouped}）` : "";
  return `${totalPomodoros} ポモ中 ${linked} がゴール紐付き${ungroupedLabel}`;
};
