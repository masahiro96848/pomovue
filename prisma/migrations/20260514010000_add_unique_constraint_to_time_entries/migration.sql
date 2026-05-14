-- 既存の重複データを削除（created_at が古い方を削除して1件だけ残す）
DELETE FROM "time_entries"
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (
      PARTITION BY user_id, task_id, started_at
      ORDER BY created_at DESC
    ) as rn
    FROM "time_entries"
  ) ranked
  WHERE rn > 1
);

-- DropIndex
DROP INDEX IF EXISTS "time_entries_user_id_idx";

-- CreateIndex (unique constraint)
CREATE UNIQUE INDEX "uq_time_entry_session" ON "time_entries"("user_id", "task_id", "started_at");
