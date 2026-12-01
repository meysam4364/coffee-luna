-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "codeHesabJari" TEXT,
ADD COLUMN     "paymentType" TEXT,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3);
