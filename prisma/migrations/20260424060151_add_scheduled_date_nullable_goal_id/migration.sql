-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "scheduled_date" DATE,
ALTER COLUMN "goal_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "tasks_user_id_scheduled_date_idx" ON "tasks"("user_id", "scheduled_date");
