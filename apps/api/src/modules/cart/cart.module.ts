
import { Module } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CartController } from "./cart.controller";
import { CartService } from "./cart.service";
import { CustomerClubModule } from "../customer-club/customer-club.module";

@Module({
  imports: [CustomerClubModule],
  controllers: [CartController],
  providers: [CartService, PrismaService],
  exports: [CartService],
})
export class CartModule {}
