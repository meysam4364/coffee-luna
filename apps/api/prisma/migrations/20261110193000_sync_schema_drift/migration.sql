-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN "description" TEXT;

-- AlterTable
ALTER TABLE "ShopSettings"
ADD COLUMN "baleAdminChatId" TEXT,
ADD COLUMN "baleBotToken" TEXT,
ADD COLUMN "baleOrderNotifications" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "zibalMerchant" TEXT;

-- AlterTable
ALTER TABLE "customer_club_rules"
ALTER COLUMN "couponExpiryDays" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "mega_menu_config"
ALTER COLUMN "sidebarBannerSize" SET DEFAULT '400*300';

-- AlterTable
ALTER TABLE "support_conversations"
ADD COLUMN "baleChatId" TEXT;

-- CreateTable
CREATE TABLE "SizeGuide" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'راهنمای سایزبندی',
    "columns" JSONB NOT NULL DEFAULT '[]',
    "rows" JSONB NOT NULL DEFAULT '[]',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "SizeGuide_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SizeGuide_productId_key"
ON "SizeGuide"("productId");

-- AddForeignKey
ALTER TABLE "SizeGuide"
ADD CONSTRAINT "SizeGuide_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id")
ON DELETE CASCADE ON UPDATE CASCADE;