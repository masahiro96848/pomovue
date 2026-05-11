/*
  Warnings:

  - You are about to drop the column `mood` on the `weekly_reviews` table. All the data in the column will be lost.
  - You are about to drop the column `reflection` on the `weekly_reviews` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "weekly_reviews" DROP COLUMN "mood",
DROP COLUMN "reflection",
ADD COLUMN     "achievement" VARCHAR(2000),
ADD COLUMN     "improvement" VARCHAR(2000),
ADD COLUMN     "next_action" VARCHAR(2000);

-- DropEnum
DROP TYPE "Mood";
