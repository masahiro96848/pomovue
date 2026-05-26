import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@external/client/db/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    weeklyReview: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

import { prisma } from "@external/client/db/prisma";

import { ensureWeeklyReviewSnapshot } from "./weekly-review-snapshot";

const USER_ID = "user-1";
// 2026-05-26 は火曜（UTC）。Sunday UTC は 2026-05-24
const POMODORO_STARTED_AT = new Date("2026-05-26T10:00:00.000Z");
const EXPECTED_WEEK_START = new Date("2026-05-24T00:00:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ensureWeeklyReviewSnapshot", () => {
  it("User.weeklyPomodoroGoal が null なら何もしない", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      weeklyPomodoroGoal: null,
    } as never);

    await ensureWeeklyReviewSnapshot(USER_ID, POMODORO_STARTED_AT);

    expect(prisma.weeklyReview.findUnique).not.toHaveBeenCalled();
    expect(prisma.weeklyReview.upsert).not.toHaveBeenCalled();
  });

  it("既存 WeeklyReview の goalSnapshot がセット済なら何もしない", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      weeklyPomodoroGoal: 6,
    } as never);
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue({
      goalSnapshot: 10,
    } as never);

    await ensureWeeklyReviewSnapshot(USER_ID, POMODORO_STARTED_AT);

    expect(prisma.weeklyReview.upsert).not.toHaveBeenCalled();
  });

  it("WeeklyReview が無ければ create で snapshot をセット", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      weeklyPomodoroGoal: 6,
    } as never);
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({} as never);

    await ensureWeeklyReviewSnapshot(USER_ID, POMODORO_STARTED_AT);

    expect(prisma.weeklyReview.upsert).toHaveBeenCalledWith({
      where: {
        userId_weekStartDate: {
          userId: USER_ID,
          weekStartDate: EXPECTED_WEEK_START,
        },
      },
      create: {
        userId: USER_ID,
        weekStartDate: EXPECTED_WEEK_START,
        goalSnapshot: 6,
      },
      update: { goalSnapshot: 6 },
    });
  });

  it("WeeklyReview があるが snapshot が null なら update で snapshot をセット", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      weeklyPomodoroGoal: 8,
    } as never);
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue({
      goalSnapshot: null,
    } as never);
    vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({} as never);

    await ensureWeeklyReviewSnapshot(USER_ID, POMODORO_STARTED_AT);

    expect(prisma.weeklyReview.upsert).toHaveBeenCalled();
    const args = vi.mocked(prisma.weeklyReview.upsert).mock.calls[0]![0]!;
    expect(args.update).toEqual({ goalSnapshot: 8 });
  });

  it("週開始日は Sunday UTC に正規化される", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      weeklyPomodoroGoal: 6,
    } as never);
    vi.mocked(prisma.weeklyReview.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.weeklyReview.upsert).mockResolvedValue({} as never);

    // 木曜（2026-05-28）にポモドーロ完了
    await ensureWeeklyReviewSnapshot(USER_ID, new Date("2026-05-28T15:00:00.000Z"));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const findArgs = vi.mocked(prisma.weeklyReview.findUnique).mock.calls[0]![0] as any;
    expect(findArgs.where.userId_weekStartDate.weekStartDate).toEqual(EXPECTED_WEEK_START);
  });
});
