
import { Injectable } from '@nestjs/common';
import { PrismaService } from "../../common/prisma.service";

@Injectable()
export class SiteConfigService {
  private defaults: Record<string, string> = {
    zarinpal_code_hesab_jari: '',
    shipping_product_code: '',
    shipping_weight_cost: '0',
    wallet_payment: 'true',
  };

  constructor(private readonly prisma: PrismaService) {}

  async get(key: string): Promise<string> {
    const cfg = await this.prisma.siteConfig.findUnique({
      where: { key },
    });

    return cfg?.value ?? this.defaults[key] ?? '';
  }

  async set(key: string, value: string): Promise<void> {
    await this.prisma.siteConfig.upsert({
      where: { key },
      update: {
        value,
      },
      create: {
        key,
        value,
      },
    });
  }
}