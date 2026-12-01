-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "trackVariantStock" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "colorCode" TEXT,
ADD COLUMN     "sizeCode" TEXT;

-- CreateTable
CREATE TABLE "accounting_invoice_lines" (
    "id" SERIAL NOT NULL,
    "invoiceNumber" INTEGER NOT NULL,
    "referenceNumber" INTEGER NOT NULL,
    "productCode" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "error" TEXT,
    "processedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "accounting_invoice_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "accounting_invoice_lines_invoiceNumber_idx" ON "accounting_invoice_lines"("invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "accounting_invoice_lines_invoiceNumber_referenceNumber_key" ON "accounting_invoice_lines"("invoiceNumber", "referenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_productId_colorCode_sizeCode_key" ON "ProductVariant"("productId", "colorCode", "sizeCode");

