import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CustomerClubService } from "./customer-club.service";
import { SmsService } from "../sms/sms.service";

@Injectable()
export class CustomerClubWorkerService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(CustomerClubWorkerService.name);
  private interval: ReturnType<typeof setInterval> | null = null;
  private running = false;

  constructor(
    private readonly customerClubService: CustomerClubService,
    private readonly smsService: SmsService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    const enabled =
      this.configService.get<string>("CUSTOMER_CLUB_SMS_SENDING_ENABLED") ===
      "true";

    this.logger.log(
      enabled
        ? "Customer Club worker started; real SMS sending is enabled"
        : "Customer Club worker started in read-only mode; SMS sending is disabled",
    );

    void this.checkQueue();

    this.interval = setInterval(() => {
      void this.checkQueue();
    }, 30_000);
  }

  onModuleDestroy() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private async checkQueue() {
    if (this.running) return;
    this.running = true;

    try {
      const enabled =
        this.configService.get<string>(
          "CUSTOMER_CLUB_SMS_SENDING_ENABLED",
        ) === "true";

      if (!enabled) {
  await this.customerClubService.cancelInvalidPendingWinBackSends(100);
        const preview =
          await this.customerClubService.previewDueSends(50);

        this.logger.log(
          `Customer Club queue preview: ${preview.count ?? 0} due; read-only mode`,
        );
        return;
      }
      await this.customerClubService.enqueueDueAbandonedCartReminders(100);
      await this.customerClubService.enqueueDueWinBackMessages(100);
      await this.customerClubService.cancelInvalidPendingWinBackSends(100);
      await this.customerClubService.failExhaustedSends();
      await this.customerClubService.markStaleStartedSendsUnknown();

      const batch = await this.customerClubService.claimDueSends(10);

      if (batch.claimed === 0) {
        this.logger.log("Customer Club queue: no due messages");
        return;
      }

      for (const message of batch.messages) {
        await this.processMessage(message, batch.claimToken);
      }
    } catch (error) {
      this.logger.error(
        "Customer Club worker queue processing failed",
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.running = false;
    }
  }

  private async processMessage(
    message: {
      id: number;
      phone: string;
      message: string;
    },
    claimToken: string,
  ) {
    let started: Awaited<
      ReturnType<CustomerClubService["beginClaimedSend"]>
    >;

    try {
      started = await this.customerClubService.beginClaimedSend(
        message.id,
        claimToken,
      );
    } catch (error) {
      try {
        await this.customerClubService.releaseClaim(
          message.id,
          claimToken,
        );
      } catch (releaseError) {
        this.logger.error(
          `Could not release claim for customer-club send ${message.id}`,
          releaseError instanceof Error
            ? releaseError.stack
            : String(releaseError),
        );
      }

      this.logger.error(
        `Could not start customer-club send ${message.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      return;
    }

    if (!started.started) {
      this.logger.warn(
        `Customer Club send ${message.id} was not started; claim may have changed`,
      );
      return;
    }

    try {
      await this.smsService.sendRaw(message.phone, message.message);
    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message.slice(0, 500)
          : "Unknown SMS provider error";

      try {
        await this.customerClubService.finalizeClaim(
          message.id,
          claimToken,
          "UNKNOWN",
          detail,
        );
      } catch (finalizeError) {
        this.logger.error(
          `SMS outcome and database finalization are uncertain for send ${message.id}`,
          finalizeError instanceof Error
            ? finalizeError.stack
            : String(finalizeError),
        );
      }

      this.logger.error(
        `Customer Club send ${message.id} has an uncertain provider outcome; automatic retry is disabled`,
      );
      return;
    }

    try {
      const result = await this.customerClubService.finalizeClaim(
        message.id,
        claimToken,
        "SENT",
      );

      if (!result.finalized) {
        this.logger.error(
          `Provider accepted customer-club send ${message.id}, but its database status was not finalized`,
        );
        return;
      }

      this.logger.log(
        `Customer Club send ${message.id} accepted by SMS provider and recorded as SENT`,
      );
    } catch (error) {
      this.logger.error(
        `Provider accepted customer-club send ${message.id}, but database finalization failed; do not retry automatically`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}