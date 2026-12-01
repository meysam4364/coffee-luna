ALTER TABLE "notification_templates"
ADD COLUMN "smsEnabled" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "notification_templates"
ADD COLUMN "smsBodyId" TEXT;