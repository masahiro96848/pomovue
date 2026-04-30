import { createTaskSchema, updateTaskSchema } from "./task.dto";

describe("createTaskSchema", () => {
  describe("有効な入力", () => {
    it("最小限の入力（titleのみ）でバリデーションが通る", () => {
      const result = createTaskSchema.safeParse({ title: "Test task" });
      expect(result.success).toBe(true);
    });

    it("titleが200文字でバリデーションが通る", () => {
      const result = createTaskSchema.safeParse({ title: "a".repeat(200) });
      expect(result.success).toBe(true);
    });

    it("priorityが'low'で有効", () => {
      const result = createTaskSchema.safeParse({ title: "Test", priority: "low" });
      expect(result.success).toBe(true);
    });

    it("priorityが'medium'で有効", () => {
      const result = createTaskSchema.safeParse({ title: "Test", priority: "medium" });
      expect(result.success).toBe(true);
    });

    it("priorityが'high'で有効", () => {
      const result = createTaskSchema.safeParse({ title: "Test", priority: "high" });
      expect(result.success).toBe(true);
    });

    it("有効なUUIDのgoalIdでバリデーションが通る", () => {
      const result = createTaskSchema.safeParse({
        title: "Test",
        goalId: "123e4567-e89b-12d3-a456-426614174000",
      });
      expect(result.success).toBe(true);
    });

    it("有効な日付文字列のdeadlineでバリデーションが通る", () => {
      const result = createTaskSchema.safeParse({ title: "Test", deadline: "2026-12-31" });
      expect(result.success).toBe(true);
    });

    it("scheduledDateがnullでバリデーションが通る", () => {
      const result = createTaskSchema.safeParse({ title: "Test", scheduledDate: null });
      expect(result.success).toBe(true);
    });
  });

  describe("goalIdの変換", () => {
    it("空文字列のgoalIdはundefinedに変換される（バリデーションエラーにならない）", () => {
      const result = createTaskSchema.safeParse({ title: "Test", goalId: "" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.goalId).toBeUndefined();
      }
    });

    it("無効なUUIDのgoalIdはバリデーションエラーになる", () => {
      const result = createTaskSchema.safeParse({ title: "Test", goalId: "invalid-uuid" });
      expect(result.success).toBe(false);
    });
  });

  describe("titleのバリデーション", () => {
    it("空文字列のtitleはバリデーションエラーになる", () => {
      const result = createTaskSchema.safeParse({ title: "" });
      expect(result.success).toBe(false);
    });

    it("201文字のtitleはバリデーションエラーになる", () => {
      const result = createTaskSchema.safeParse({ title: "a".repeat(201) });
      expect(result.success).toBe(false);
    });
  });

  describe("priorityのバリデーション", () => {
    it("無効なpriorityはバリデーションエラーになる", () => {
      const result = createTaskSchema.safeParse({ title: "Test", priority: "urgent" });
      expect(result.success).toBe(false);
    });

    it("空文字列のpriorityはundefinedに変換される", () => {
      const result = createTaskSchema.safeParse({ title: "Test", priority: "" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.priority).toBeUndefined();
      }
    });
  });

  describe("deadlineのバリデーション", () => {
    it("無効な日付文字列はバリデーションエラーになる", () => {
      const result = createTaskSchema.safeParse({ title: "Test", deadline: "not-a-date" });
      expect(result.success).toBe(false);
    });
  });
});

describe("updateTaskSchema", () => {
  it("空オブジェクトでバリデーションが通る（全フィールドoptional）", () => {
    const result = updateTaskSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("statusが'todo'で有効", () => {
    const result = updateTaskSchema.safeParse({ status: "todo" });
    expect(result.success).toBe(true);
  });

  it("statusが'in_progress'で有効", () => {
    const result = updateTaskSchema.safeParse({ status: "in_progress" });
    expect(result.success).toBe(true);
  });

  it("statusが'done'で有効", () => {
    const result = updateTaskSchema.safeParse({ status: "done" });
    expect(result.success).toBe(true);
  });

  it("無効なstatusはバリデーションエラーになる", () => {
    const result = updateTaskSchema.safeParse({ status: "invalid" });
    expect(result.success).toBe(false);
  });

  it("部分的な更新（titleのみ）でバリデーションが通る", () => {
    const result = updateTaskSchema.safeParse({ title: "Updated title" });
    expect(result.success).toBe(true);
  });
});
