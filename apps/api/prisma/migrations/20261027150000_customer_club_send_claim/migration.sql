ALTER TABLE "customer_club_sends"
  ADD COLUMN "claimedAt" TIMESTAMPTZ(6),
  ADD COLUMN "claimToken" TEXT;
