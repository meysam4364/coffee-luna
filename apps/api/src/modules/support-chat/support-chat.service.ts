import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomBytes } from "node:crypto";
import { PrismaService } from "../../common/prisma.service";
import { BaleBotService } from "./bale-bot.service";
@Injectable()
export class SupportChatService {
  constructor(
  private readonly prisma: PrismaService,
  private readonly baleBot: BaleBotService,
) {}

  async startConversation(visitorName: string, visitorPhone: string) {
    const name = visitorName.trim();
    const phone = visitorPhone.replace(/[\s()-]/g, "");

    if (name.length < 2 || name.length > 100) {
      throw new BadRequestException("نام واردشده معتبر نیست.");
    }

    if (!/^\+?[0-9]{10,15}$/.test(phone)) {
      throw new BadRequestException("شماره موبایل معتبر نیست.");
    }

    const conversation = await this.prisma.supportConversation.create({
      data: {
        publicToken: randomBytes(32).toString("hex"),
        visitorName: name,
        visitorPhone: phone,
      },
      select: {
        publicToken: true,
        visitorName: true,
        status: true,
        createdAt: true,
      },
    });

    return conversation;
  }


async sendVisitorMessage(publicToken: string, text: string) {
  const messageText = text.trim();

  if (!messageText || messageText.length > 3000) {
    throw new BadRequestException(
      "پیام باید بین ۱ تا ۳۰۰۰ نویسه باشد.",
    );
  }

  const conversation =
    await this.prisma.supportConversation.findUnique({
      where: { publicToken },
      select: {
        id: true,
        status: true,
        visitorName: true,
        visitorPhone: true,
      },
    });

  if (!conversation || conversation.status !== "OPEN") {
    throw new NotFoundException("گفت‌وگوی فعالی پیدا نشد.");
  }

  const message = await this.prisma.supportMessage.create({
    data: {
      conversationId: conversation.id,
      sender: "VISITOR",
      source: "WEB",
      text: messageText,
    },
    select: {
      id: true,
      sender: true,
      text: true,
      createdAt: true,
    },
  });

  await this.prisma.supportConversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: new Date() },
  });

const adminChatIds = this.baleBot.getAdminChatIds();

if (adminChatIds.length > 0) {
  const notification = [
    "📩 پیام جدید از چت سایت",
    `گفت‌وگو: #${conversation.id}`,
    `مشتری: ${conversation.visitorName}`,
    `تلفن: ${conversation.visitorPhone || "ثبت نشده"}`,
    "",
    messageText,
    "",
    "برای پاسخ در همین چت بله بنویس:",
    `/reply ${conversation.id} متن پاسخ`,
  ].join("\n");

  await Promise.all(
    adminChatIds.map((chatId) =>
      this.baleBot.sendText(chatId, notification).catch((error) => {
        console.error(
          `ارسال پیام پشتیبانی به شناسه ${chatId} ناموفق بود:`,
          error instanceof Error ? error.message : error,
        );
      }),
    ),
  );
}

return message;
}

  async getMessages(publicToken: string, afterId = 0) {
    const conversation =
      await this.prisma.supportConversation.findUnique({
        where: { publicToken },
        select: { id: true, status: true },
      });

    if (!conversation) {
      throw new NotFoundException("گفت‌وگو پیدا نشد.");
    }

    const messages = await this.prisma.supportMessage.findMany({
      where: {
        conversationId: conversation.id,
        id: { gt: afterId },
      },
      orderBy: { id: "asc" },
      take: 100,
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
      },
    });

    return {
      status: conversation.status,
      messages,
    };
  }

  
  async getAdminConversations(status?: string) {
    const normalizedStatus = status?.trim().toUpperCase();

    if (
      normalizedStatus &&
      !["OPEN", "CLOSED"].includes(normalizedStatus)
    ) {
      throw new BadRequestException("وضعیت گفت‌وگو معتبر نیست.");
    }

    const conversations = await this.prisma.supportConversation.findMany({
      where: normalizedStatus ? { status: normalizedStatus } : undefined,
      orderBy: { lastMessageAt: "desc" },
      take: 100,
      select: {
        id: true,
        visitorName: true,
        visitorPhone: true,
        status: true,
        lastMessageAt: true,
        createdAt: true,
        messages: {
          orderBy: { id: "desc" },
          take: 1,
          select: {
            text: true,
            sender: true,
            createdAt: true,
          },
        },
      },
    });

    return conversations;
  }

  async sendAdminMessage(conversationId: number, text: string) {
    const messageText = text.trim();

    if (!messageText || messageText.length > 3000) {
      throw new BadRequestException(
        "پیام باید بین ۱ تا ۳۰۰۰ نویسه باشد.",
      );
    }

    const conversation = await this.prisma.supportConversation.findUnique({
      where: { id: conversationId },
      select: { id: true, status: true, baleChatId: true },
    });

    if (!conversation || conversation.status !== "OPEN") {
      throw new NotFoundException("گفت‌وگوی فعالی پیدا نشد.");
    }

    const message = await this.prisma.supportMessage.create({
      data: {
        conversationId,
        sender: "ADMIN",
        source: "ADMIN",
        text: messageText,
      },
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
      },
    });

    await this.prisma.supportConversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });
    if (conversation.baleChatId) {
  try {
    await this.baleBot.sendText(
      conversation.baleChatId,
      `پشتیبانی آنلاین:\n${messageText}`,
    );
  } catch (error) {
    console.error(
      "ارسال پاسخ پشتیبانی به بله ناموفق بود:",
      error instanceof Error ? error.message : error,
    );
  }
}

    return message;
  }


  async getAdminMessages(conversationId: number, afterId = 0) {
    const conversation = await this.prisma.supportConversation.findUnique({
  where: { id: conversationId },
  select: { id: true, status: true, baleChatId: true },
});

    if (!conversation) {
      throw new NotFoundException("گفت‌وگو پیدا نشد.");
    }

    const messages = await this.prisma.supportMessage.findMany({
      where: {
        conversationId,
        id: { gt: afterId },
      },
      orderBy: { id: "asc" },
      take: 100,
      select: {
        id: true,
        sender: true,
        source: true,
        text: true,
        createdAt: true,
      },
    });

    return {
      conversationId,
      status: conversation.status,
      messages,
    };
  }


}
