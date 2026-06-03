import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { throwApiError } from "./error";

describe("throwApiError", () => {
  const location = { href: "" };

  beforeEach(() => {
    location.href = "";
    vi.stubGlobal("location", location);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("API エラーの message を持つ Error を投げる", () => {
    const apiError = { error: { code: "bad_request", message: "不正なリクエストです" } };
    expect(() => throwApiError(apiError, "失敗しました")).toThrow("不正なリクエストです");
  });

  it("401（unauthorized）でログイン画面へリダイレクトする", () => {
    const apiError = { error: { code: "unauthorized", message: "認証が必要です" } };
    expect(() => throwApiError(apiError, "失敗しました")).toThrow("認証が必要です");
    expect(location.href).toBe("/login");
  });

  it("unauthorized 以外ではリダイレクトしない", () => {
    const apiError = { error: { code: "not_found", message: "見つかりません" } };
    expect(() => throwApiError(apiError, "失敗しました")).toThrow("見つかりません");
    expect(location.href).toBe("");
  });

  it("API エラー形式でなければ fallback メッセージを投げる", () => {
    expect(() => throwApiError(null, "フォールバック")).toThrow("フォールバック");
    expect(() => throwApiError({ foo: "bar" }, "フォールバック")).toThrow("フォールバック");
  });

  it("message が空なら fallback を使う", () => {
    const apiError = { error: { code: "internal_error", message: "" } };
    expect(() => throwApiError(apiError, "フォールバック")).toThrow("フォールバック");
  });
});
