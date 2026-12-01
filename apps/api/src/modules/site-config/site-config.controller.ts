import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Put,
} from '@nestjs/common';
import { SiteConfigService } from './site-config.service';

@Controller('site-config')
export class SiteConfigController {
  constructor(
    private readonly siteConfigService: SiteConfigService,
  ) {}

  @Get('shipping-product-code')
  async getShippingProductCode() {
    const value = await this.siteConfigService.get(
      'shipping_product_code',
    );

    return {
      success: true,
      value,
    };
  }

  @Put('shipping-product-code')
  async setShippingProductCode(
    @Body() body: { value: string },
  ) {
    const value = body.value?.trim() ?? '';

    await this.siteConfigService.set(
      'shipping_product_code',
      value,
    );

    return {
      success: true,
      value,
    };
  }

  @Get('shipping-weight-cost')
  async getShippingWeightCost() {
    const storedValue = await this.siteConfigService.get(
      'shipping_weight_cost',
    );

    const value = Number(storedValue);

    return {
      success: true,
      value: Number.isFinite(value) && value >= 0 ? value : 0,
    };
  }

  @Put('shipping-weight-cost')
  async setShippingWeightCost(
    @Body() body: { value: number },
  ) {
    const value = Number(body?.value);

    if (!Number.isSafeInteger(value) || value < 0) {
      throw new BadRequestException(
        'هزینه هر کیلوگرم باید یک عدد صحیح و غیرمنفی باشد',
      );
    }

    await this.siteConfigService.set(
      'shipping_weight_cost',
      String(value),
    );

    return {
      success: true,
      value,
    };
  }
}