import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

import { PrismaService } from "../../common/prisma.service";
import { UpdateShippingMethodDto } from "./dto/update-shipping-method.dto";
import { UpdateProvinceShippingRateDto } from "./dto/update-province-shipping-rate.dto";
import { provinces } from "@atlas-shop/shared-types";

@Injectable()
export class ShippingService {
  constructor(private prisma: PrismaService) {}

  // -----------------------------
  // Legacy shipping methods
  // -----------------------------

  async getMethods() {
    return this.prisma.shippingMethod.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
  }

  async getAllMethods() {
    return this.prisma.shippingMethod.findMany({
      orderBy: { sortOrder: "asc" },
    });
  }

  async getMethod(slug: string) {
    return this.prisma.shippingMethod.findUnique({
      where: { slug },
    });
  }

  async updateMethod(id: number, data: UpdateShippingMethodDto) {
    const method = await this.prisma.shippingMethod.findUnique({
      where: { id },
    });

    if (!method) {
      throw new NotFoundException("روش ارسال پیدا نشد");
    }

    if (data.isDefault === true) {
      await this.prisma.shippingMethod.updateMany({
        where: {
          id: { not: id },
        },
        data: {
          isDefault: false,
        },
      });
    }

    return this.prisma.shippingMethod.update({
      where: { id },
      data,
    });
  }

  async getDefaultMethod() {
    return this.prisma.shippingMethod.findFirst({
      where: {
        isActive: true,
        isDefault: true,
      },
      orderBy: {
        sortOrder: "asc",
      },
    });
  }

  async calculate(methodSlug: string, subtotal: number, weight?: number) {
    const method = await this.getMethod(methodSlug);

    if (!method || !method.isActive) {
      return {
        valid: false,
        method: methodSlug,
        baseCost: 0,
        weightCost: 0,
        totalCost: 0,
        estimatedDays: null,
      };
    }

    const freeThreshold = method.freeThreshold.toNumber();
    const basePrice = method.basePrice.toNumber();

    const cost =
      freeThreshold > 0 && subtotal >= freeThreshold
        ? 0
        : basePrice;

    let weightCost = 0;

    if (weight && weight > 0 && method.weightCost.greaterThan(0)) {
      weightCost =
        Math.ceil(weight / 1000) * method.weightCost.toNumber();
    }

    return {
      valid: true,
      method: method.slug,
      name: method.name,
      baseCost: cost,
      weightCost,
      totalCost: cost + weightCost,
      estimatedDays: method.estimatedDays,
    };
  }

  // -----------------------------
  // Province shipping rates
  // -----------------------------

  async getAllProvinceRates() {
    const savedRates = await this.prisma.provinceShippingRate.findMany({
      orderBy: {
        province: "asc",
      },
    });

    const ratesByProvince = new Map(
      savedRates.map((rate) => [rate.province, rate]),
    );

    return provinces.map((province) => {
      const savedRate = ratesByProvince.get(province.name);

      return {
        province: province.name,
        price: savedRate ? savedRate.price.toNumber() : 0,
        isActive: savedRate?.isActive ?? false,
        configured: Boolean(savedRate),
      };
    });
  }

async getProvinceRate(province: string) {
  const isKnownProvince = provinces.some(
    (item) => item.name === province,
  );

  if (!isKnownProvince) {
    throw new BadRequestException("استان انتخاب‌شده معتبر نیست");
  }

  const rate = await this.prisma.provinceShippingRate.findUnique({
    where: { province },
  });

  return {
    province,
    price: rate ? rate.price.toNumber() : 0,
    isActive: rate?.isActive ?? false,
    configured: Boolean(rate),
  };
}

  async updateProvinceRate(
    province: string,
    data: UpdateProvinceShippingRateDto,
  ) {
    const isKnownProvince = provinces.some(
      (item) => item.name === province,
    );

    if (!isKnownProvince) {
      throw new BadRequestException("استان انتخاب‌شده معتبر نیست");
    }

    if (
      !Number.isSafeInteger(data.price) ||
      data.price < 0
    ) {
      throw new BadRequestException(
        "مبلغ تعرفه باید عدد صحیح و غیرمنفی باشد",
      );
    }

    return this.prisma.provinceShippingRate.upsert({
      where: { province },
      create: {
        province,
        price: data.price,
        isActive: data.isActive,
      },
      update: {
        price: data.price,
        isActive: data.isActive,
      },
    });
  }
}