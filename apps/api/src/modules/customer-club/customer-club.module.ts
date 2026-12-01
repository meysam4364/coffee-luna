import { Module } from "@nestjs/common";
import { CouponsModule } from "../coupons/coupons.module";
import { SmsModule } from "../sms/sms.module";
import { CustomerClubService } from "./customer-club.service";
import { CustomerClubController } from "./customer-club.controller";
import { CustomerClubWorkerService } from "./customer-club-worker.service";

@Module({
  imports: [CouponsModule, SmsModule],
  controllers: [CustomerClubController],
  providers: [CustomerClubService, CustomerClubWorkerService],
  exports: [CustomerClubService],
})
export class CustomerClubModule {}
