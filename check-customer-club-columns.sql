SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'customer_club_sends'
  AND column_name IN ('claimedAt', 'claimToken', 'sendStartedAt')
ORDER BY column_name;
