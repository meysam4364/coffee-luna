import { Module } from "@nestjs/common";
import { PromoBannersController } from "./promo-banners.controller";
import { PromoBannersService } from "./promo-banners.service";
import { PrismaService } from "../../common/prisma.service";

@Module({
  controllers: [PromoBannersController],
  providers: [PromoBannersService, PrismaService],
  exports: [PromoBannersService],
})
export class PromoBannersModule {}