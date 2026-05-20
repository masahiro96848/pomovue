import type { NextActionItem } from "@external/dto/weekly-review/next-action.dto";

import type { GoalStat } from "../types/review";

// ─── 入力型 ───

export type GoalInfo = {
  id: string;
  name: string;
  endDate: string | null;
};

export type PrevActionWithResult = {
  action: NextActionItem;
  /** 達成率（0〜1）。null は判定不能 */
  achievementRate: number | null;
};

export type ProposalInput = {
  /** 今週のゴール別ポモドーロ統計 */
  currentByGoal: GoalStat[];
  /** 先週のゴール別ポモドーロ統計 */
  prevByGoal: GoalStat[];
  /** アクティブなゴール一覧 */
  activeGoals: GoalInfo[];
  /** 先週の採用済みアクションと達成結果 */
  prevAdoptedActions: PrevActionWithResult[];
  /** 基準日（提案生成時点の日付。期限判定に使用） */
  today: string;
};

// ─── 出力型 ───

export type Proposal = {
  text: string;
  goalId: string | null;
  targetValue: number;
  targetUnit: "pomo";
  direction: "min";
  source: "auto";
};

// ─── 定数 ───

const DECREASE_THRESHOLD = 0.3;
const DEADLINE_WEEKS = 4;
const MAX_PROPOSALS = 3;
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

// ─── メイン関数 ───

/** 4つの条件から週間目標の提案を生成する純粋関数 */
export function generateProposals(input: ProposalInput): Proposal[] {
  const proposals: Proposal[] = [];

  // 条件1: 先週比 30%以上減少
  for (const current of input.currentByGoal) {
    const prev = input.prevByGoal.find((p) => p.goalName === current.goalName);
    if (!prev || prev.pomodoroCount === 0) continue;

    const decreaseRate = (prev.pomodoroCount - current.pomodoroCount) / prev.pomodoroCount;
    if (decreaseRate >= DECREASE_THRESHOLD) {
      const goal = input.activeGoals.find((g) => g.name === current.goalName);
      proposals.push({
        text: `${current.goalName}に週${prev.pomodoroCount} pomo使う`,
        goalId: goal?.id ?? null,
        targetValue: prev.pomodoroCount,
        targetUnit: "pomo",
        direction: "min",
        source: "auto",
      });
    }
  }

  // 条件2: アクティブゴールに 0 pomo
  const currentGoalNames = new Set(input.currentByGoal.map((g) => g.goalName));
  for (const goal of input.activeGoals) {
    const hasPomo = currentGoalNames.has(goal.name);
    if (!hasPomo) {
      proposals.push({
        text: `${goal.name}に時間を使う`,
        goalId: goal.id,
        targetValue: 1,
        targetUnit: "pomo",
        direction: "min",
        source: "auto",
      });
    }
  }

  // 条件3: 先週の採用アクションが未達（達成率 < 1.0）
  for (const { action, achievementRate } of input.prevAdoptedActions) {
    if (achievementRate !== null && achievementRate < 1.0) {
      proposals.push({
        text: `${action.text}（再チャレンジ）`,
        goalId: action.goalId,
        targetValue: action.targetValue ?? 1,
        targetUnit: "pomo",
        direction: "min",
        source: "auto",
      });
    }
  }

  // 条件4: ゴールの期限が4週以内
  const todayMs = new Date(input.today).getTime();
  for (const goal of input.activeGoals) {
    if (!goal.endDate) continue;

    const endMs = new Date(goal.endDate).getTime();
    const weeksRemaining = (endMs - todayMs) / MS_PER_WEEK;

    if (weeksRemaining > 0 && weeksRemaining <= DEADLINE_WEEKS) {
      const isAlreadyProposed = proposals.some((p) => p.goalId === goal.id);
      if (!isAlreadyProposed) {
        const currentStat = input.currentByGoal.find((g) => g.goalName === goal.name);
        const currentPomo = currentStat?.pomodoroCount ?? 0;
        const suggestedPomo = Math.max(currentPomo + 1, 3);

        proposals.push({
          text: `${goal.name}のペースを週${suggestedPomo}に上げる`,
          goalId: goal.id,
          targetValue: suggestedPomo,
          targetUnit: "pomo",
          direction: "min",
          source: "auto",
        });
      }
    }
  }

  return proposals.slice(0, MAX_PROPOSALS);
}
