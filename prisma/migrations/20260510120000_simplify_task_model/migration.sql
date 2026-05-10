-- 1. in_progress のタスクを todo に変換
UPDATE tasks SET status = 'todo' WHERE status = 'in_progress';

-- 2. deadline カラムを削除
ALTER TABLE tasks DROP COLUMN IF EXISTS deadline;

-- 3. enum から in_progress を削除
-- デフォルト値を一旦外してから型を変更し、再設定する
ALTER TABLE tasks ALTER COLUMN status DROP DEFAULT;
ALTER TYPE "TaskStatus" RENAME TO "TaskStatus_old";
CREATE TYPE "TaskStatus" AS ENUM ('todo', 'done');
ALTER TABLE tasks ALTER COLUMN status TYPE "TaskStatus" USING status::text::"TaskStatus";
DROP TYPE "TaskStatus_old";
ALTER TABLE tasks ALTER COLUMN status SET DEFAULT 'todo'::"TaskStatus";
