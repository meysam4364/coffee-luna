CREATE TABLE "support_conversations" (
    "id" SERIAL NOT NULL,
    "publicToken" TEXT NOT NULL,
    "visitorName" TEXT NOT NULL,
    "visitorPhone" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "lastMessageAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "support_conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "support_messages" (
    "id" SERIAL NOT NULL,
    "conversationId" INTEGER NOT NULL,
    "sender" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'WEB',
    "externalChatId" TEXT,
    "externalMessageId" TEXT,
    "externalUpdateId" BIGINT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "support_messages_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "support_conversations_publicToken_key" ON "support_conversations"("publicToken");
CREATE INDEX "support_conversations_status_lastMessageAt_idx" ON "support_conversations"("status", "lastMessageAt");
CREATE INDEX "support_conversations_visitorPhone_idx" ON "support_conversations"("visitorPhone");
CREATE UNIQUE INDEX "support_messages_externalUpdateId_key" ON "support_messages"("externalUpdateId");
CREATE INDEX "support_messages_conversationId_createdAt_idx" ON "support_messages"("conversationId", "createdAt");

ALTER TABLE "support_messages"
ADD CONSTRAINT "support_messages_conversationId_fkey"
FOREIGN KEY ("conversationId") REFERENCES "support_conversations"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
