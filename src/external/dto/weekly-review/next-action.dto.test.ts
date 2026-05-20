import { nextActionItemSchema, nextActionsSchema } from "./next-action.dto";

const validAutoAction = {
  text: "確定申告",
  goalId: "123e4567-e89b-12d3-a456-426614174000",
  targetValue: 3,
  targetUnit: "pomo" as const,
  direction: "min" as const,
  adopted: true,
  source: "auto" as const,
};

const validManualAction = {
  text: "リスニング教材を追加する",
  goalId: null,
  targetValue: null,
  targetUnit: null,
  direction: null,
  adopted: true,
  source: "manual" as const,
};

describe("nextActionItemSchema", () => {
  describe("正常系", () => {
    it("自動提案（pomo）が通る", () => {
      const result = nextActionItemSchema.safeParse(validAutoAction);
      expect(result.success).toBe(true);
    });

    it("自動提案（hours）が通る", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        targetValue: 2,
        targetUnit: "hours",
      });
      expect(result.success).toBe(true);
    });

    it("手動追加（goalId/targetValue/targetUnit/direction が null）が通る", () => {
      const result = nextActionItemSchema.safeParse(validManualAction);
      expect(result.success).toBe(true);
    });

    it("adopted が false でも通る", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        adopted: false,
      });
      expect(result.success).toBe(true);
    });
  });

  describe("異常系", () => {
    it("text が空文字だと失敗する", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        text: "",
      });
      expect(result.success).toBe(false);
    });

    it("text が 200文字を超えると失敗する", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        text: "a".repeat(201),
      });
      expect(result.success).toBe(false);
    });

    it("goalId が不正な UUID だと失敗する", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        goalId: "not-a-uuid",
      });
      expect(result.success).toBe(false);
    });

    it("targetUnit が不正な値だと失敗する", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        targetUnit: "minutes",
      });
      expect(result.success).toBe(false);
    });

    it("targetValue が 0 だと失敗する", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        targetValue: 0,
      });
      expect(result.success).toBe(false);
    });

    it("targetValue が負数だと失敗する", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        targetValue: -1,
      });
      expect(result.success).toBe(false);
    });

    it("source が不正な値だと失敗する", () => {
      const result = nextActionItemSchema.safeParse({
        ...validAutoAction,
        source: "unknown",
      });
      expect(result.success).toBe(false);
    });

    it("adopted が未指定だと失敗する", () => {
      const { adopted: _, ...withoutAdopted } = validAutoAction;
      const result = nextActionItemSchema.safeParse(withoutAdopted);
      expect(result.success).toBe(false);
    });
  });
});

describe("nextActionsSchema", () => {
  it("空配列が通る", () => {
    const result = nextActionsSchema.safeParse([]);
    expect(result.success).toBe(true);
  });

  it("複数アクションの配列が通る", () => {
    const result = nextActionsSchema.safeParse([validAutoAction, validManualAction]);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(2);
    }
  });

  it("10個を超えると失敗する", () => {
    const actions = Array.from({ length: 11 }, () => validAutoAction);
    const result = nextActionsSchema.safeParse(actions);
    expect(result.success).toBe(false);
  });
});
