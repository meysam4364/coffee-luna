DO $$
BEGIN
  CREATE TYPE "ShippingPaymentType" AS ENUM (
    'PREPAID',
    'CASH_ON_DELIVERY'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Order"
ADD COLUMN IF NOT EXISTS "shippingPaymentType"
"ShippingPaymentType"
NOT NULL DEFAULT 'PREPAID';