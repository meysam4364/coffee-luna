import { Module } from "@nestjs/common";
import { AccountingService } from "./accounting.service";
import { AccountingClientService } from "./accounting-client.service";

@Module({
  providers: [
    AccountingService,
    AccountingClientService,
  ],
  exports: [
    AccountingService,
  ],
})
export class AccountingModule {}