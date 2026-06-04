import * as v from "valibot";
import { describe, expect, it } from "vitest";

import { goalFormSchema, toGoalCreateInput, toGoalUpdateInput } from "./schema";

import type { GoalFormValues } from "./schema";

const base: GoalFormValues = {
  name: "学習",
  description: "",
  color: "#6b7280",
  startDate: "",
  endDate: "",
  status: "active",
};

describe("goalFormSchema", () => {
  it("有効な入力を受理する", () => {
    expect(v.safeParse(goalFormSchema, base).success).toBe(true);
  });

  it("ゴール名が空なら失敗する", () => {
    const result = v.safeParse(goalFormSchema, { ...base, name: "" });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("ゴール名を入力してください");
  });

  it("ゴール名が100文字超なら失敗する", () => {
    const result = v.safeParse(goalFormSchema, { ...base, name: "あ".repeat(101) });
    expect(result.success).toBe(false);
  });

  it("終了日が開始日より前なら失敗する", () => {
    const result = v.safeParse(goalFormSchema, {
      ...base,
      startDate: "2026-06-10",
      endDate: "2026-06-01",
    });
    expect(result.success).toBe(false);
    expect(result.issues?.[0]?.message).toBe("終了日は開始日以降にしてください");
  });

  it("終了日が開始日以降なら受理する", () => {
    const result = v.safeParse(goalFormSchema, {
      ...base,
      startDate: "2026-06-01",
      endDate: "2026-06-10",
    });
    expect(result.success).toBe(true);
  });

  it("一方の日付だけ未入力なら受理する", () => {
    const result = v.safeParse(goalFormSchema, { ...base, startDate: "2026-06-01", endDate: "" });
    expect(result.success).toBe(true);
  });
});

describe("toGoalCreateInput", () => {
  it("空文字を undefined に正規化し status を含めない", () => {
    const result = toGoalCreateInput(base);
    expect(result).toEqual({
      name: "学習",
      description: undefined,
      color: "#6b7280",
      startDate: undefined,
      endDate: undefined,
    });
    expect("status" in result).toBe(false);
  });
});

describe("toGoalUpdateInput", () => {
  it("status を含めて返す", () => {
    const result = toGoalUpdateInput({ ...base, status: "completed" });
    expect(result.status).toBe("completed");
  });
});
