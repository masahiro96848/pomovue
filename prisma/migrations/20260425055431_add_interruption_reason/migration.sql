-- CreateEnum
CREATE TYPE "InterruptionReason" AS ENUM ('external', 'self', 'meeting', 'other');

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "estimated_pomodoros" INTEGER,
ADD COLUMN     "scheduled_end_time" TIMESTAMP(3),
ADD COLUMN     "scheduled_start_time" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "time_entries" ADD COLUMN     "interruption_reason" "InterruptionReason",
ALTER COLUMN "goal_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "tasks_user_id_scheduled_date_scheduled_start_time_idx" ON "tasks"("user_id", "scheduled_date", "scheduled_start_time");
