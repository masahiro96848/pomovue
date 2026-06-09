import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@external/api-client/client";

import { createTask, deleteTask, fetchCalendarTasks, updateTask } from "./tasks";

import type { Mock } from "vitest";

vi.mock("@external/api-client/client", () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
}));

const mockGet = apiClient.GET as unknown as Mock;
const mockPost = apiClient.POST as unknown as Mock;
const mockPatch = apiClient.PATCH as unknown as Mock;
const mockDelete = apiClient.DELETE as unknown as Mock;

const sampleTask = {
  id: "t1",
  userId: "u1",
  title: "設計レビュー",
  status: "todo",
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
};

describe("fetchCalendarTasks", () => {
  beforeEach(() => mockGet.mockReset());

  it("成功時に data.data を返し from/to を query で渡す", async () => {
    mockGet.mockResolvedValue({ data: { data: [sampleTask] }, error: undefined });

    await expect(fetchCalendarTasks("2026-06-09", "2026-06-09")).resolves.toEqual([sampleTask]);
    expect(mockGet).toHaveBeenCalledWith("/api/tasks/calendar", {
      params: { query: { from: "2026-06-09", to: "2026-06-09" } },
    });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockGet.mockResolvedValue({
      data: undefined,
      error: { error: { code: "internal_error", message: "取得失敗" } },
    });

    await expect(fetchCalendarTasks("2026-06-09", "2026-06-09")).rejects.toThrow("取得失敗");
  });
});

describe("createTask", () => {
  beforeEach(() => mockPost.mockReset());

  it("成功時に作成された task を返す", async () => {
    mockPost.mockResolvedValue({ data: { data: sampleTask }, error: undefined });

    await expect(createTask({ title: "設計レビュー" })).resolves.toEqual(sampleTask);
    expect(mockPost).toHaveBeenCalledWith("/api/tasks", { body: { title: "設計レビュー" } });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPost.mockResolvedValue({
      data: undefined,
      error: { error: { code: "validation_error", message: "作成失敗" } },
    });

    await expect(createTask({ title: "" })).rejects.toThrow("作成失敗");
  });
});

describe("updateTask", () => {
  beforeEach(() => mockPatch.mockReset());

  it("成功時に更新された task を返す", async () => {
    const updated = { ...sampleTask, status: "done" };
    mockPatch.mockResolvedValue({ data: { data: updated }, error: undefined });

    await expect(updateTask("t1", { status: "done" })).resolves.toEqual(updated);
    expect(mockPatch).toHaveBeenCalledWith("/api/tasks/{id}", {
      params: { path: { id: "t1" } },
      body: { status: "done" },
    });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockPatch.mockResolvedValue({
      data: undefined,
      error: { error: { code: "not_found", message: "更新失敗" } },
    });

    await expect(updateTask("t1", { status: "done" })).rejects.toThrow("更新失敗");
  });
});

describe("deleteTask", () => {
  beforeEach(() => mockDelete.mockReset());

  it("成功時は例外を投げない", async () => {
    mockDelete.mockResolvedValue({ data: undefined, error: undefined });

    await expect(deleteTask("t1")).resolves.toBeUndefined();
    expect(mockDelete).toHaveBeenCalledWith("/api/tasks/{id}", {
      params: { path: { id: "t1" } },
    });
  });

  it("error 時に message を持つ Error を投げる", async () => {
    mockDelete.mockResolvedValue({
      error: { error: { code: "not_found", message: "削除失敗" } },
    });

    await expect(deleteTask("t1")).rejects.toThrow("削除失敗");
  });
});
