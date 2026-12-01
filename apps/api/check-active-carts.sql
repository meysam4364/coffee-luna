SELECT
  "userId",
  COUNT(*) AS active_cart_count,
  ARRAY_AGG("id" ORDER BY "updatedAt" DESC) AS cart_ids
FROM customer_club_carts
WHERE "status" = 'ACTIVE'
GROUP BY "userId"
HAVING COUNT(*) > 1
ORDER BY COUNT(*) DESC;
