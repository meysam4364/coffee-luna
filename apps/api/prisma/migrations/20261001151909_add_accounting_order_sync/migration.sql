-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "accountingShom" INTEGER,
ADD COLUMN     "accountingSynced" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "accountingSyncedAt" TIMESTAMPTZ;
