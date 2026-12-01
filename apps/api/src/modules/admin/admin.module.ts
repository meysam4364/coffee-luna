import { Module } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { AdminController } from "./admin.controller";
import { AdminSettingsService } from "./admin-settings.service";
import { WalletModule } from "../wallet/wallet.module";
import { SettingsModule } from "../settings/settings.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { SupportChatModule } from "../support-chat/support-chat.module";

@Module({
  imports: [
    WalletModule,
    SettingsModule,
    NotificationsModule,
    SupportChatModule,
  ],
  controllers: [AdminController],
  providers: [AdminSettingsService, PrismaService],
})
export class AdminModule {}
