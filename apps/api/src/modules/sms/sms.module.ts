import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaService } from "../../common/prisma.service";
import { SettingsModule } from "../settings/settings.module";
import { SmsService } from "./sms.service";

@Module({
  imports: [ConfigModule, SettingsModule],
  providers: [SmsService, PrismaService],
  exports: [SmsService],
})
export class SmsModule {}