import {
  createTimeEntrySchema,
  focusLevelSchema,
  interruptionReasonSchema,
  sessionTypeSchema,
  updateTimeEntrySchema,
} from "./time-entry.dto";

import type { CreateTimeEntryInput } from "./time-entry.dto";

// ─── focusLevelSchema ───

describe("focusLevelSchema", () => {
  it.each(["high", "medium", "low"])("'%s' を受け入れる", (value) => {
    expect(focusLevelSchema.safeParse(value).success).toBe(true);
  });

  it("不正な値を拒否する", () => {
    expect(focusLevelSchema.safeParse("invalid").success).toBe(false);
  });

  it("空文字を拒否する", () => {
    expect(focusLevelSchema.safeParse("").success).toBe(false);
  });
});

// ─── sessionTypeSchema ───

describe("sessionTypeSchema", () => {
  it.each(["pomodoro", "manual"])("'%s' を受け入れる", (value) => {
    expect(sessionTypeSchema.safeParse(value).success).toBe(true);
  });

  it("不正な値を拒否する", () => {
    expect(sessionTypeSchema.safeParse("break").success).toBe(false);
  });
});

// ─── interruptionReasonSchema ───

describe("interruptionReasonSchema", () => {
  it.each(["external", "self", "meeting", "other"])("'%s' を受け入れる", (value) => {
    expect(interruptionReasonSchema.safeParse(value).success).toBe(true);
  });

  it("不正な値を拒否する", () => {
    expect(interruptionReasonSchema.safeParse("unknown").success).toBe(false);
  });
});

// ─── createTimeEntrySchema ───

describe("createTimeEntrySchema", () => {
  const validInput: CreateTimeEntryInput = {
    taskId: "550e8400-e29b-41d4-a716-446655440000",
    startedAt: "2026-05-15T10:00:00.000Z",
    endedAt: "2026-05-15T10:25:00.000Z",
    durationMinutes: 25,
    focusLevel: "high",
    sessionType: "pomodoro",
    completed: true,
  };

  it("正常な入力を受け入れる", () => {
    const result = createTimeEntrySchema.safeParse(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.taskId).toBe(validInput.taskId);
      expect(result.data.durationMinutes).toBe(25);
      expect(result.data.completed).toBe(true);
    }
  });

  it("focusLevel が null の場合を受け入れる", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, focusLevel: null });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.focusLevel).toBeNull();
    }
  });

  it("interruptionReason を省略可能", () => {
    const result = createTimeEntrySchema.safeParse(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.interruptionReason).toBeUndefined();
    }
  });

  it("interruptionReason に null を許容する", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, interruptionReason: null });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.interruptionReason).toBeNull();
    }
  });

  it("interruptionReason に有効な値を許容する", () => {
    const result = createTimeEntrySchema.safeParse({
      ...validInput,
      interruptionReason: "external",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.interruptionReason).toBe("external");
    }
  });

  it("completed のデフォルト値は true", () => {
    const { completed: _, ...withoutCompleted } = validInput;
    void _;
    const result = createTimeEntrySchema.safeParse(withoutCompleted);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.completed).toBe(true);
    }
  });

  it("taskId が UUID でない場合に拒否する", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, taskId: "not-a-uuid" });
    expect(result.success).toBe(false);
  });

  it("durationMinutes が 0 以下の場合に拒否する", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, durationMinutes: 0 });
    expect(result.success).toBe(false);
  });

  it("durationMinutes が小数の場合に拒否する", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, durationMinutes: 1.5 });
    expect(result.success).toBe(false);
  });

  it("startedAt が datetime 形式でない場合に拒否する", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, startedAt: "2026-05-15" });
    expect(result.success).toBe(false);
  });

  it("必須フィールドが欠けている場合に拒否する", () => {
    const result = createTimeEntrySchema.safeParse({ taskId: validInput.taskId });
    expect(result.success).toBe(false);
  });

  it("不正な focusLevel を拒否する", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, focusLevel: "very_high" });
    expect(result.success).toBe(false);
  });

  it("不正な sessionType を拒否する", () => {
    const result = createTimeEntrySchema.safeParse({ ...validInput, sessionType: "break" });
    expect(result.success).toBe(false);
  });
});

// ─── updateTimeEntrySchema ───

describe("updateTimeEntrySchema", () => {
  it("focusLevel に 'high' を受け入れる", () => {
    const result = updateTimeEntrySchema.safeParse({ focusLevel: "high" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.focusLevel).toBe("high");
    }
  });

  it("focusLevel に null を受け入れる", () => {
    const result = updateTimeEntrySchema.safeParse({ focusLevel: null });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.focusLevel).toBeNull();
    }
  });

  it("不正な focusLevel を拒否する", () => {
    const result = updateTimeEntrySchema.safeParse({ focusLevel: "invalid" });
    expect(result.success).toBe(false);
  });
});
