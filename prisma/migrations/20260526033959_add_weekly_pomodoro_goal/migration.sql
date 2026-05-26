-- AlterTable
ALTER TABLE "users" ADD COLUMN     "weekly_pomodoro_goal" INTEGER;
ALTER TABLE "users" ADD CONSTRAINT "users_weekly_pomodoro_goal_check" CHECK ("weekly_pomodoro_goal" BETWEEN 1 AND 50);

-- AlterTable
ALTER TABLE "weekly_reviews" ADD COLUMN     "goal_snapshot" INTEGER;
ALTER TABLE "weekly_reviews" ADD CONSTRAINT "weekly_reviews_goal_snapshot_check" CHECK ("goal_snapshot" BETWEEN 1 AND 50);
