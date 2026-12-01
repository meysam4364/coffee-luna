import { Module } from "@nestjs/common";
import { SupportChatService } from "./support-chat.service";
import { SupportChatController } from "./support-chat.controller";
import { BaleBotService } from "./bale-bot.service";
import { SettingsModule } from "../settings/settings.module";

@Module({
  imports: [SettingsModule],
  providers: [SupportChatService, BaleBotService],
  controllers: [SupportChatController],
  exports: [BaleBotService],
})
export class SupportChatModule {}
