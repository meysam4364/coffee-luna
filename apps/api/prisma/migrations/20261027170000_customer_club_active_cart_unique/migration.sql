
CREATE UNIQUE INDEX "customer_club_carts_one_active_per_user_key"
ON "customer_club_carts" ("userId")
WHERE "status" = 'ACTIVE';