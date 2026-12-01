CREATE TABLE "province_shipping_rates" (
    "id" SERIAL NOT NULL,
    "province" TEXT NOT NULL,
    "price" DECIMAL(12,0) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "province_shipping_rates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "province_shipping_rates_province_key"
ON "province_shipping_rates"("province");