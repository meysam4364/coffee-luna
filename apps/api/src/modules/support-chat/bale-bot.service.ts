import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { EncryptionService } from "../settings/encryption.service";

type BaleUpdate = {
  update_id: number;
  message?: {
    message_id?: number;
    text?: string;
    chat?: { id: number | string };
  };
};

type BaleResponse<T> = {
  ok: boolean;
  result?: T;
  description?: string;
};


@Injectable()
export class BaleBotService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BaleBotService.name);
  private token: string | undefined;
  private adminChatIds: string[] = [];
  private running = false;
  private offset = 0;
  private pollTask?: Promise<void>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}

  async onModuleInit() {
    try {
      await this.reloadConfiguration();
    } catch (error) {
      this.logger.error(
        "Failed to load Bale configuration.",
        error instanceof Error ? error.stack : String(error),
      );
      this.token = process.env.BALE_BOT_TOKEN?.trim();
      this.adminChatIds = (process.env.BALE_ADMIN_CHAT_ID || "")
  .split(/[\n,;]+/)
  .map((id) => id.trim())
  .filter(Boolean);
      this.syncPolling();
    }
  }

  async reloadConfiguration() {
    const settings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
      select: {
        baleBotToken: true,
        baleAdminChatId: true,
      },
    });

    const storedToken = settings?.baleBotToken?.trim();

    this.token = storedToken
      ? this.encryption.decrypt(storedToken)
      : process.env.BALE_BOT_TOKEN?.trim();

    const savedChatIds =
  settings?.baleAdminChatId?.trim() ||
  process.env.BALE_ADMIN_CHAT_ID?.trim() ||
  "";

this.adminChatIds = [...new Set(
  savedChatIds
    .split(/[\n,;]+/)
    .map((id) => id.trim())
    .filter(Boolean)
)];

    this.syncPolling();
  }

  private syncPolling() {
    if (this.token && !this.running) {
      this.running = true;
      this.pollTask = this.pollLoop();
      this.logger.log("Bale polling started.");
    } else if (!this.token && this.running) {
      this.running = false;
      this.logger.warn("Bale polling stopped: no bot token configured.");
    }
  }

  async onModuleDestroy() {
    this.running = false;
    await this.pollTask;
  }

  private async callBale<T>(
    method: string,
    body?: Record<string, unknown>,
  ): Promise<T> {
    if (!this.token) {
      throw new Error("BALE_BOT_TOKEN is missing");
    }

    const response = await fetch(
      `https://tapi.bale.ai/bot${this.token}/${method}`,
      {
        method: body ? "POST" : "GET",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(40_000),
      },
    );

    const data = (await response.json()) as BaleResponse<T>;

    if (!response.ok || !data.ok) {
      throw new Error(data.description || `Bale API error: ${method}`);
    }

    return data.result as T;
  }

  async sendText(chatId: string, text: string) {
    return this.callBale("sendMessage", {
      chat_id: chatId,
      text,
    });
  }
 getAdminChatIds(): string[] {
  return [...this.adminChatIds];
}

  private async pollLoop() {
    while (this.running) {
      try {
        const updates = await this.callBale<BaleUpdate[]>("getUpdates", {
          offset: this.offset,
          limit: 50,
          timeout: 30,
        });

        for (const update of updates || []) {
          this.offset = Math.max(this.offset, update.update_id + 1);

          try {
            await this.handleUpdate(update);
          } catch (error) {
            this.logger.error(
              `Failed to process Bale update ${update.update_id}`,
              error instanceof Error ? error.stack : String(error),
            );
          }
        }
      } catch (error) {
        if (!this.running) break;

        this.logger.warn(
          `Bale polling error: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );

        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
  }


  private async handleUpdate(update: BaleUpdate) {
    const message = update.message;
    const chatId = message?.chat?.id;

    if (chatId === undefined || !message?.text?.trim()) return;

    const text = message.text.trim();
    const chatIdString = String(chatId);
    const isAdminChat = this.adminChatIds.includes(chatIdString);

    // نمایش شناسه چت؛ برای بررسی تنظیمات
    if (text === "/myid") {
      await this.sendText(
        chatIdString,
        `شناسه چت شما: ${chatIdString}`,
      );
      return;
    }

    // فقط چت مدیر اجازه پاسخ‌دادن به مشتری را دارد
    if (text.startsWith("/reply")) {
      if (!isAdminChat) {
        await this.sendText(
          chatIdString,
          "اجازه پاسخ‌دادن به گفت‌وگوهای پشتیبانی را ندارید.",
        );
        return;
      }

      const match = text.match(/^\/reply(?:@\w+)?\s+(\d+)\s+([\s\S]+)$/);

      if (!match) {
        await this.sendText(
          chatIdString,
          "قالب پاسخ:\n/reply شناسه_گفت‌وگو متن پاسخ",
        );
        return;
      }

      const conversationId = Number(match[1]);
      const replyText = match[2].trim();

      if (!Number.isSafeInteger(conversationId) || !replyText) {
        await this.sendText(
          chatIdString,
          "شناسه گفت‌وگو یا متن پاسخ معتبر نیست.",
        );
        return;
      }

      const conversation =
        await this.prisma.supportConversation.findUnique({
          where: { id: conversationId },
          select: { id: true, status: true },
        });

      if (!conversation || conversation.status !== "OPEN") {
        await this.sendText(
          chatIdString,
          "گفت‌وگوی باز و معتبری با این شناسه پیدا نشد.",
        );
        return;
      }

      await this.prisma.supportMessage.create({
        data: {
          conversationId: conversation.id,
          sender: "ADMIN",
          source: "BALE",
          text: replyText,
          externalChatId: chatIdString,
          externalMessageId:
            message.message_id === undefined
              ? null
              : String(message.message_id),
          externalUpdateId: BigInt(update.update_id),
        },
      });

      await this.prisma.supportConversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date() },
      });

      await this.sendText(
        chatIdString,
        `پاسخ در گفت‌وگوی سایت ثبت شد. (شماره ${conversation.id})`,
      );
      return;
    }

    // پیام‌های عادی نباید به‌عنوان پیام مشتری ثبت شوند.
    if (isAdminChat) {
      await this.sendText(
        chatIdString,
        "برای پاسخ به مشتری از این قالب استفاده کن:\n/reply شناسه_گفت‌وگو متن پاسخ",
      );
    } else {
      await this.sendText(
        chatIdString,
        "این ربات برای دریافت پیام‌های پشتیبانی فروشگاه از طریق سایت تنظیم شده است.",
      );
    }
  }

}
