import { fetchTodayPomodoroStats } from "./useGetTodayPomodoroStats";

const mockEntries = [
  { id: "1", durationMinutes: 25, completed: true, sessionType: "pomodoro" },
  { id: "2", durationMinutes: 25, completed: true, sessionType: "pomodoro" },
  { id: "3", durationMinutes: 10, completed: false, sessionType: "pomodoro" },
];

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("fetchTodayPomodoroStats", () => {
  it("completed: true のエントリのみ completedCount にカウントされる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { items: mockEntries } }), { status: 200 }),
    );

    const stats = await fetchTodayPomodoroStats("2026-05-13");

    expect(stats.completedCount).toBe(2);
  });

  it("totalMinutes は中断分を含む全エントリの作業時間を集計する", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { items: mockEntries } }), { status: 200 }),
    );

    const stats = await fetchTodayPomodoroStats("2026-05-13");

    // 25 + 25 + 10 = 60（中断の10分も含む）
    expect(stats.totalMinutes).toBe(60);
  });

  it("エントリが空の場合は初期値を返す", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { items: [] } }), { status: 200 }),
    );

    const stats = await fetchTodayPomodoroStats("2026-05-13");

    expect(stats.completedCount).toBe(0);
    expect(stats.totalMinutes).toBe(0);
  });

  it("API リクエストに tzOffset が含まれる", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ data: { items: [] } }), { status: 200 }));

    await fetchTodayPomodoroStats("2026-05-13");

    const url = fetchSpy.mock.calls[0]![0] as string;
    expect(url).toContain("tzOffset=");
  });

  it("API エラー時は例外を投げる", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "server error" }), { status: 500 }),
    );

    await expect(fetchTodayPomodoroStats("2026-05-13")).rejects.toThrow();
  });
});
