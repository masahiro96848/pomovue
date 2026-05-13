-- AlterTable
ALTER TABLE "pomodoro_schedules" ADD COLUMN     "session_start" TIMESTAMP(3) NOT NULL DEFAULT now();

-- 既存レコード対応のデフォルトを除去
ALTER TABLE "pomodoro_schedules" ALTER COLUMN "session_start" DROP DEFAULT;
