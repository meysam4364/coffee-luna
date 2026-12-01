-- CreateTable
CREATE TABLE "customer_club_rules" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "delayDays" INTEGER NOT NULL,
    "stepOrder" INTEGER NOT NULL DEFAULT 1,
    "messageTemplate" TEXT NOT NULL,
    "couponType" TEXT,
    "couponValue" DECIMAL(12,0),
    "couponMinOrder" DECIMAL(12,0),
    "couponMaxUses" INTEGER,
    "couponExpiryDays" INTEGER,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "customer_club_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_club_carts" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "cartKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "lastActivityAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "convertedAt" TIMESTAMPTZ(6),
    "cancelledAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "customer_club_carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_club_campaigns" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "messageTemplate" TEXT NOT NULL,
    "audienceType" TEXT NOT NULL,
    "audienceConfig" JSONB,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "scheduledAt" TIMESTAMPTZ(6),
    "startedAt" TIMESTAMPTZ(6),
    "completedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "customer_club_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_club_sends" (
    "id" SERIAL NOT NULL,
    "eventKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "userId" INTEGER,
    "phone" TEXT NOT NULL,
    "ruleId" INTEGER,
    "cartId" INTEGER,
    "campaignId" INTEGER,
    "stepOrder" INTEGER,
    "couponId" INTEGER,
    "message" TEXT NOT NULL,
    "scheduledAt" TIMESTAMPTZ(6),
    "sentAt" TIMESTAMPTZ(6),
    "error" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "customer_club_sends_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_club_rules_type_isActive_delayDays_idx" ON "customer_club_rules"("type", "isActive", "delayDays");

-- CreateIndex
CREATE INDEX "customer_club_carts_status_lastActivityAt_idx" ON "customer_club_carts"("status", "lastActivityAt");

-- CreateIndex
CREATE INDEX "customer_club_carts_userId_status_idx" ON "customer_club_carts"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "customer_club_carts_userId_cartKey_key" ON "customer_club_carts"("userId", "cartKey");

-- CreateIndex
CREATE INDEX "customer_club_campaigns_status_scheduledAt_idx" ON "customer_club_campaigns"("status", "scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "customer_club_sends_eventKey_key" ON "customer_club_sends"("eventKey");

CREATE INDEX "customer_club_sends_status_scheduledAt_idx" ON "customer_club_sends"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "customer_club_sends_userId_kind_status_idx" ON "customer_club_sends"("userId", "kind", "status");

-- CreateIndex
CREATE INDEX "customer_club_sends_cartId_stepOrder_idx" ON "customer_club_sends"("cartId", "stepOrder");

-- CreateIndex
CREATE INDEX "customer_club_sends_campaignId_status_idx" ON "customer_club_sends"("campaignId", "status");

-- AddForeignKey
ALTER TABLE "customer_club_carts" ADD CONSTRAINT "customer_club_carts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_club_sends" ADD CONSTRAINT "customer_club_sends_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "customer_club_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_club_sends" ADD CONSTRAINT "customer_club_sends_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_club_sends" ADD CONSTRAINT "customer_club_sends_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_club_sends" ADD CONSTRAINT "customer_club_sends_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "customer_club_carts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_club_sends" ADD CONSTRAINT "customer_club_sends_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "customer_club_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;
