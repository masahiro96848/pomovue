-- Milestone モデルを削除（タイムボックスモデルへの移行）
-- 既存の 2 マイルストーン + 11 タスクの milestone_id は破棄される（タスク自体は goal_id で保持）

-- DropForeignKey
ALTER TABLE "tasks" DROP CONSTRAINT IF EXISTS "tasks_milestone_id_fkey";

-- DropIndex (Task.milestoneId)
DROP INDEX IF EXISTS "tasks_milestone_id_idx";

-- DropColumn (Task.milestoneId)
ALTER TABLE "tasks" DROP COLUMN IF EXISTS "milestone_id";

-- DropForeignKey (Milestone -> Goal / User)
ALTER TABLE "milestones" DROP CONSTRAINT IF EXISTS "milestones_goal_id_fkey";
ALTER TABLE "milestones" DROP CONSTRAINT IF EXISTS "milestones_user_id_fkey";

-- DropTable
DROP TABLE IF EXISTS "milestones";

-- DropEnum
DROP TYPE IF EXISTS "MilestoneStatus";
