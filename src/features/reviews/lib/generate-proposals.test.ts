import { generateProposals } from "./generate-proposals";

import type { GoalInfo, PrevActionWithResult, ProposalInput } from "./generate-proposals";

const baseInput: ProposalInput = {
  currentByGoal: [],
  prevByGoal: [],
  activeGoals: [],
  prevAdoptedActions: [],
  today: "2026-05-20",
};

const goalA: GoalInfo = { id: "goal-a", name: "確定申告", endDate: null };
const goalB: GoalInfo = { id: "goal-b", name: "英語学習", endDate: null };
const goalC: GoalInfo = { id: "goal-c", name: "副業", endDate: null };

describe("generateProposals", () => {
  // ─── 条件1: 先週比 30%以上減少 ───

  describe("条件1: 先週比 30%以上減少", () => {
    it("30%以上減少したゴールに提案を生成する", () => {
      const result = generateProposals({
        ...baseInput,
        currentByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 2, totalMinutes: 50 },
        ],
        prevByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 5, totalMinutes: 125 },
        ],
        activeGoals: [goalA],
      });

      expect(result).toHaveLength(1);
      expect(result[0]?.text).toBe("確定申告に週5 pomo使う");
      expect(result[0]?.goalId).toBe("goal-a");
      expect(result[0]?.targetValue).toBe(5);
      expect(result[0]?.source).toBe("auto");
    });

    it("29%減少では提案を生成しない", () => {
      const result = generateProposals({
        ...baseInput,
        currentByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 8, totalMinutes: 200 },
        ],
        prevByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 10, totalMinutes: 250 },
        ],
        activeGoals: [goalA],
      });

      expect(result).toHaveLength(0);
    });

    it("先週 0 pomo のゴールは対象外", () => {
      const result = generateProposals({
        ...baseInput,
        currentByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 0, totalMinutes: 0 },
        ],
        prevByGoal: [{ goalName: "確定申告", goalColor: null, pomodoroCount: 0, totalMinutes: 0 }],
        activeGoals: [goalA],
      });

      expect(result).toHaveLength(0);
    });
  });

  // ─── 条件2: アクティブゴールに 0 pomo ───

  describe("条件2: アクティブゴールに 0 pomo", () => {
    it("ポモドーロが 0 のアクティブゴールに提案を生成する", () => {
      const result = generateProposals({
        ...baseInput,
        currentByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 3, totalMinutes: 75 },
        ],
        activeGoals: [goalA, goalB],
      });

      expect(result).toHaveLength(1);
      expect(result[0]?.text).toBe("英語学習に時間を使う");
      expect(result[0]?.goalId).toBe("goal-b");
      expect(result[0]?.targetValue).toBe(1);
    });

    it("全ゴールにポモドーロがあれば提案なし", () => {
      const result = generateProposals({
        ...baseInput,
        currentByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 3, totalMinutes: 75 },
          { goalName: "英語学習", goalColor: null, pomodoroCount: 2, totalMinutes: 50 },
        ],
        activeGoals: [goalA, goalB],
      });

      expect(result).toHaveLength(0);
    });
  });

  // ─── 条件3: 先週の採用アクションが未達 ───

  describe("条件3: 先週の採用アクションが未達", () => {
    it("達成率 < 1.0 のアクションに再チャレンジ提案を生成する", () => {
      const prevAction: PrevActionWithResult = {
        action: {
          text: "確定申告に週3 pomo使う",
          goalId: "goal-a",
          targetValue: 3,
          targetUnit: "pomo",
          direction: "min",
          adopted: true,
          source: "auto",
        },
        achievementRate: 0.67,
      };

      const result = generateProposals({
        ...baseInput,
        prevAdoptedActions: [prevAction],
      });

      expect(result).toHaveLength(1);
      expect(result[0]?.text).toBe("確定申告に週3 pomo使う（再チャレンジ）");
      expect(result[0]?.targetValue).toBe(3);
    });

    it("達成率 1.0（達成済み）のアクションは提案しない", () => {
      const prevAction: PrevActionWithResult = {
        action: {
          text: "確定申告に週3 pomo使う",
          goalId: "goal-a",
          targetValue: 3,
          targetUnit: "pomo",
          direction: "min",
          adopted: true,
          source: "auto",
        },
        achievementRate: 1.0,
      };

      const result = generateProposals({
        ...baseInput,
        prevAdoptedActions: [prevAction],
      });

      expect(result).toHaveLength(0);
    });

    it("達成率 null（判定不能）のアクションは提案しない", () => {
      const prevAction: PrevActionWithResult = {
        action: {
          text: "リスニング教材を追加する",
          goalId: null,
          targetValue: null,
          targetUnit: null,
          direction: null,
          adopted: true,
          source: "manual",
        },
        achievementRate: null,
      };

      const result = generateProposals({
        ...baseInput,
        prevAdoptedActions: [prevAction],
      });

      expect(result).toHaveLength(0);
    });
  });

  // ─── 条件4: ゴールの期限が4週以内 ───

  describe("条件4: ゴールの期限が4週以内", () => {
    it("期限が4週以内のゴールに提案を生成する", () => {
      const goalWithDeadline: GoalInfo = {
        id: "goal-d",
        name: "TOEIC",
        endDate: "2026-06-10",
      };

      const result = generateProposals({
        ...baseInput,
        activeGoals: [goalWithDeadline],
        currentByGoal: [{ goalName: "TOEIC", goalColor: null, pomodoroCount: 2, totalMinutes: 50 }],
        today: "2026-05-20",
      });

      expect(result).toHaveLength(1);
      expect(result[0]?.text).toBe("TOEICのペースを週3に上げる");
      expect(result[0]?.goalId).toBe("goal-d");
      expect(result[0]?.targetValue).toBe(3);
    });

    it("期限が4週より先のゴールは対象外", () => {
      const goalFarAway: GoalInfo = {
        id: "goal-d",
        name: "TOEIC",
        endDate: "2026-08-01",
      };

      const result = generateProposals({
        ...baseInput,
        activeGoals: [goalFarAway],
        currentByGoal: [{ goalName: "TOEIC", goalColor: null, pomodoroCount: 3, totalMinutes: 75 }],
        today: "2026-05-20",
      });

      expect(result).toHaveLength(0);
    });

    it("期限がないゴールは対象外", () => {
      const result = generateProposals({
        ...baseInput,
        activeGoals: [goalA],
        currentByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 3, totalMinutes: 75 },
        ],
      });

      expect(result).toHaveLength(0);
    });

    it("期限が過ぎたゴールは対象外", () => {
      const expiredGoal: GoalInfo = {
        id: "goal-d",
        name: "TOEIC",
        endDate: "2026-05-10",
      };

      const result = generateProposals({
        ...baseInput,
        activeGoals: [expiredGoal],
        currentByGoal: [{ goalName: "TOEIC", goalColor: null, pomodoroCount: 3, totalMinutes: 75 }],
        today: "2026-05-20",
      });

      expect(result).toHaveLength(0);
    });

    it("既に他の条件で提案済みのゴールは重複しない", () => {
      const goalWithDeadline: GoalInfo = {
        id: "goal-a",
        name: "確定申告",
        endDate: "2026-06-10",
      };

      const result = generateProposals({
        ...baseInput,
        activeGoals: [goalWithDeadline],
        currentByGoal: [],
        today: "2026-05-20",
      });

      // 条件2（0 pomo）で1件のみ。条件4は重複で除外
      expect(result).toHaveLength(1);
      expect(result[0]?.text).toBe("確定申告に時間を使う");
    });
  });

  // ─── 複合ケース ───

  describe("複合ケース", () => {
    it("提案が 0件の場合は空配列を返す", () => {
      const result = generateProposals(baseInput);
      expect(result).toHaveLength(0);
    });

    it("最大3件に制限される", () => {
      const result = generateProposals({
        ...baseInput,
        activeGoals: [goalA, goalB, goalC, { id: "goal-d", name: "読書", endDate: null }],
        currentByGoal: [],
      });

      expect(result).toHaveLength(3);
    });

    it("複数条件が同時に該当する場合", () => {
      const prevAction: PrevActionWithResult = {
        action: {
          text: "英語学習に週2 pomo使う",
          goalId: "goal-b",
          targetValue: 2,
          targetUnit: "pomo",
          direction: "min",
          adopted: true,
          source: "auto",
        },
        achievementRate: 0.5,
      };

      const result = generateProposals({
        ...baseInput,
        currentByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 1, totalMinutes: 25 },
        ],
        prevByGoal: [
          { goalName: "確定申告", goalColor: null, pomodoroCount: 5, totalMinutes: 125 },
        ],
        activeGoals: [goalA, goalB],
        prevAdoptedActions: [prevAction],
      });

      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(result.length).toBeLessThanOrEqual(3);

      const texts = result.map((p) => p.text);
      expect(texts).toContain("確定申告に週5 pomo使う");
      expect(texts).toContain("英語学習に週2 pomo使う（再チャレンジ）");
    });
  });
});
