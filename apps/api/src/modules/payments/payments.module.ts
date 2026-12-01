
import { Module } from "@nestjs/common";
import { PaymentsController } from "./payments.controller";
import { PaymentsService } from "./payments.service";
import { SettingsModule } from "../settings/settings.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { EmailModule } from "../email/email.module";
import { SmsModule } from "../sms/sms.module";
import { NotificationTemplatesModule } from "../notification-templates/notification-templates.module";
import { SupportChatModule } from "../support-chat/support-chat.module";
import { InventoryModule } from "../inventory/inventory.module";

@Module({
  imports: [
    SettingsModule,
    NotificationsModule,
    EmailModule,
    SmsModule,
    NotificationTemplatesModule,
    SupportChatModule,
    InventoryModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
