CREATE TABLE "accounting_return_sale_lines" (
    "id" SERIAL NOT NULL,
    "invoiceNumber" INTEGER NOT NULL,
    "referenceNumber" INTEGER NOT NULL,
    "productCode" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "error" TEXT,
    "processedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounting_return_sale_lines_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "accounting_return_sale_lines_invoiceNumber_referenceNumber_key"
ON "accounting_return_sale_lines"("invoiceNumber", "referenceNumber");

CREATE INDEX "accounting_return_sale_lines_invoiceNumber_idx"
ON "accounting_return_sale_lines"("invoiceNumber");