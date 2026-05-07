import { createTaskSchema, updateTaskSchema } from "./task.dto";

describe("createTaskSchema — 変換ロジック", () => {
  describe("goalId", () => {
    it("空文字列はundefinedに変換される", () => {
      const result = createTaskSchema.safeParse({ title: "Test", goalId: "" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.goalId).toBeUndefined();
      }
    });
  });

  describe("priority", () => {
    it("空文字列はundefinedに変換される", () => {
      const result = createTaskSchema.safeParse({ title: "Test", priority: "" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.priority).toBeUndefined();
      }
    });
  });
});

describe("updateTaskSchema — 変換ロジック", () => {
  describe("goalId", () => {
    it("空文字列はnullに変換される（既存ゴールをクリア）", () => {
      const result = updateTaskSchema.safeParse({ goalId: "" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.goalId).toBeNull();
      }
    });

    it("未指定はundefinedのまま（フィールドスキップ）", () => {
      const result = updateTaskSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.goalId).toBeUndefined();
      }
    });

    it("有効なUUIDはそのまま通る", () => {
      const uuid = "123e4567-e89b-12d3-a456-426614174000";
      const result = updateTaskSchema.safeParse({ goalId: uuid });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.goalId).toBe(uuid);
      }
    });
  });

  describe("priority", () => {
    it("空文字列はnullに変換される（重要フラグ解除）", () => {
      const result = updateTaskSchema.safeParse({ priority: "" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.priority).toBeNull();
      }
    });

    it("未指定はundefinedのまま（フィールドスキップ）", () => {
      const result = updateTaskSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.priority).toBeUndefined();
      }
    });

    it("'high'はそのまま通る", () => {
      const result = updateTaskSchema.safeParse({ priority: "high" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.priority).toBe("high");
      }
    });
  });

  describe("複合更新", () => {
    it("goalIdクリア + priorityクリアの同時更新が通る", () => {
      const result = updateTaskSchema.safeParse({ goalId: "", priority: "" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.goalId).toBeNull();
        expect(result.data.priority).toBeNull();
      }
    });
  });
});
