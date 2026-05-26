-- AlterTable
ALTER TABLE "users" ADD COLUMN     "onboarded_at" TIMESTAMP(3),
ADD COLUMN     "usage_purpose" VARCHAR(20);

-- 既存ユーザーへのバックフィル: 既に登録済みのユーザーには再オンボーディングを表示しない。
-- created_at をそのまま onboarded_at に入れることで、いつから登録しているユーザーかが残る。
UPDATE "users" SET "onboarded_at" = "created_at" WHERE "onboarded_at" IS NULL;
