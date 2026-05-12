-- AlterTable
ALTER TABLE "pomodoro_schedules" ADD COLUMN     "fcm_token_id" UUID;

-- AddForeignKey
ALTER TABLE "pomodoro_schedules" ADD CONSTRAINT "pomodoro_schedules_fcm_token_id_fkey" FOREIGN KEY ("fcm_token_id") REFERENCES "fcm_tokens"("id") ON DELETE SET NULL ON UPDATE CASCADE;
