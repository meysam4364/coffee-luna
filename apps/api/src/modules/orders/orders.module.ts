
import { Module } from "@nestjs/common";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { CouponsModule } from "../coupons/coupons.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { EmailModule } from "../email/email.module";
import { ShippingModule } from "../shipping/shipping.module";
import { SmsModule } from "../sms/sms.module";
import { NotificationTemplatesModule } from "../notification-templates/notification-templates.module";
import { SupportChatModule } from "../support-chat/support-chat.module";
import { CustomerClubModule } from "../customer-club/customer-club.module";
import { SiteConfigModule } from "../site-config/site-config.module";
import { InventoryModule } from "../inventory/inventory.module";
import { OrdersPaymentExpiryWorker } from "./orders-payment-expiry-worker.service";
import { PaymentsModule } from "../payments/payments.module";

@Module({
  imports: [
    CouponsModule,
    NotificationsModule,
    EmailModule,
    ShippingModule,
    SiteConfigModule,
    SmsModule,
    NotificationTemplatesModule,
    SupportChatModule,
    CustomerClubModule,
    InventoryModule,
    PaymentsModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService, OrdersPaymentExpiryWorker],
  exports: [OrdersService],
})
export class OrdersModule {}
