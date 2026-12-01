import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { OrdersService } from "./orders.service";

@Injectable()
export class OrdersPaymentExpiryWorker
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(OrdersPaymentExpiryWorker.name);
  private interval: ReturnType<typeof setInterval> | null = null;
  private running = false;

constructor(
  private readonly ordersService: OrdersService,
) {}

 onModuleInit() {
  if (process.env.NODE_ENV === "test") {
    this.logger.log(
      "Orders payment expiry worker disabled during tests",
    );
    return;
  }

  this.logger.log("Orders payment expiry worker started");

  void this.checkExpiredOrders();

  this.interval = setInterval(() => {
    void this.checkExpiredOrders();
  }, 30_000);
}

  onModuleDestroy() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private async checkExpiredOrders() {
    if (this.running) return;

    this.running = true;

    try {
      const count = await this.ordersService.expireUnpaidOnlineOrders(100);

      if (count > 0) {
        this.logger.log(`Automatically cancelled ${count} expired orders`);
      }
    } catch (error) {
      this.logger.error(
        "Orders payment expiry check failed",
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.running = false;
    }
  }
}