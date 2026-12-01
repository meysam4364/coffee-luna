/*
  Warnings:

  - A unique constraint covering the columns `[nonce]` on the table `Payment` will be added. If there are existing duplicate values, this will fail.
  - Changed the type of `contentJson` on the `page_revisions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'VENDOR';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "WalletTransactionType" ADD VALUE 'BONUS';
ALTER TYPE "WalletTransactionType" ADD VALUE 'PAYMENT';
ALTER TYPE "WalletTransactionType" ADD VALUE 'ADMIN_ADJUST';

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_orderId_fkey";

-- DropForeignKey
ALTER TABLE "Review" DROP CONSTRAINT "Review_userId_fkey";

-- AlterTable
ALTER TABLE "CartItem" ALTER COLUMN "variantId" DROP NOT NULL,
ALTER COLUMN "variantId" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "nonce" TEXT,
ADD COLUMN     "verifiedAt" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "Review" ALTER COLUMN "userId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "ShopSettings" ALTER COLUMN "shopName" SET DEFAULT 'فروشگاه';

-- AlterTable
ALTER TABLE "page_revisions" DROP COLUMN "contentJson",
ADD COLUMN     "contentJson" JSONB NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Payment_nonce_key" ON "Payment"("nonce");

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
