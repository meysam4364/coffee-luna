ALTER TABLE "customer_club_rules"
ADD COLUMN "couponMaxOrder" DECIMAL(12,0),
ADD COLUMN "couponMaxDiscountAmount" DECIMAL(12,0),
ADD COLUMN "couponStartsAt" TIMESTAMPTZ(6),
ADD COLUMN "couponExpiresAt" TIMESTAMPTZ(6);
