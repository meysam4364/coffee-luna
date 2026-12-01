import { Module } from "@nestjs/common";

import { AccountingSyncController } from "./accounting-sync.controller";

import { ProductsModule } from "../products/products.module";
import { SiteConfigModule } from '../site-config/site-config.module';
@Module({
  imports: [
    ProductsModule,
    SiteConfigModule,
  ],

  controllers: [
    AccountingSyncController,
  ],

})
export class AccountingSyncModule {}