import { prisma } from "@external/client/db/prisma";

import { requireAuth } from "@lib/api-auth";
import { handleApiError, successResponse } from "@lib/api-response";

/** Date → "YYYY-MM-DD" or null */
const toDateStr = (date: Date | null): string | null => date?.toISOString().split("T")[0] ?? null;

const TASK_SELECT = {
  id: true,
  title: true,
  priority: true,
  scheduledDate: true,
} as const;

type TaskRow = { id: string; title: string; priority: string | null; scheduledDate: Date | null };

const formatTask = (t: TaskRow) => ({
  id: t.id,
  title: t.title,
  priority: t.priority,
  scheduledDate: toDateStr(t.scheduledDate),
});

export async function GET() {
  try {
    const { user } = await requireAuth();

    const goals = await prisma.goal.findMany({
      where: { userId: user.id, status: "active" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        color: true,
        startDate: true,
        endDate: true,
        milestones: {
          where: { status: "open" },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            title: true,
            startDate: true,
            endDate: true,
            tasks: {
              where: { userId: user.id, status: "todo" },
              orderBy: { createdAt: "asc" },
              select: TASK_SELECT,
            },
          },
        },
        tasks: {
          where: { userId: user.id, status: "todo", milestoneId: null },
          orderBy: { createdAt: "asc" },
          select: TASK_SELECT,
        },
      },
    });

    const tree = goals.map((goal) => ({
      id: goal.id,
      name: goal.name,
      color: goal.color,
      startDate: toDateStr(goal.startDate),
      endDate: toDateStr(goal.endDate),
      milestones: goal.milestones.map((ms) => ({
        id: ms.id,
        title: ms.title,
        startDate: toDateStr(ms.startDate),
        endDate: toDateStr(ms.endDate),
        tasks: ms.tasks.map(formatTask),
      })),
      unassignedTasks: goal.tasks.map(formatTask),
    }));

    return successResponse(tree);
  } catch (error) {
    return handleApiError(error);
  }
}
