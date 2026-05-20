-- AlterTable
ALTER TABLE "weekly_reviews" ADD COLUMN     "memo" VARCHAR(2000);

-- RenameIndex
ALTER INDEX "uq_time_entry_session" RENAME TO "time_entries_user_id_task_id_started_at_key";
