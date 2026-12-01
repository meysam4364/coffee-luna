/*
  Warnings:

  - A unique constraint covering the columns `[accountingCode]` on the table `Category` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[accountingCode]` on the table `Product` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "accountingCode" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "accountingCode" TEXT,
ADD COLUMN     "accountingLastModified" TIMESTAMPTZ,
ADD COLUMN     "accountingPrice" DECIMAL(12,0),
ADD COLUMN     "accountingSyncedAt" TIMESTAMPTZ,
ADD COLUMN     "accountingTaxPercent" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "accounting_stock" (
    "id" SERIAL NOT NULL,
    "accountingCode" TEXT NOT NULL,
    "warehouseCode" TEXT NOT NULL,
    "basteh" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "joz" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "quantity" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMPTZ NOT NULL,
    "productId" INTEGER NOT NULL,

    CONSTRAINT "accounting_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounting_sync_state" (
    "id" SERIAL NOT NULL,
    "syncType" TEXT NOT NULL,
    "lastSyncAt" TIMESTAMPTZ,
    "lastSuccessfulAt" TIMESTAMPTZ,
    "lastError" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "accounting_sync_state_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "accounting_stock_productId_idx" ON "accounting_stock"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "accounting_stock_accountingCode_warehouseCode_key" ON "accounting_stock"("accountingCode", "warehouseCode");

-- CreateIndex
CREATE UNIQUE INDEX "accounting_sync_state_syncType_key" ON "accounting_sync_state"("syncType");

-- CreateIndex
CREATE UNIQUE INDEX "Category_accountingCode_key" ON "Category"("accountingCode");

-- CreateIndex
CREATE UNIQUE INDEX "Product_accountingCode_key" ON "Product"("accountingCode");

-- AddForeignKey
ALTER TABLE "accounting_stock" ADD CONSTRAINT "accounting_stock_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
