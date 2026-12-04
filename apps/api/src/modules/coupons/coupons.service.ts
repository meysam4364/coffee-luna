
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CreateCouponDto, UpdateCouponDto } from "./dto/create-coupon.dto";

@Injectable()
export class CouponsService {
  constructor(private prisma: PrismaService) {}

  private normalizeType(type: string): "PERCENT" | "FIXED" {
    if (type === "percent" || type === "PERCENT") {
      return "PERCENT";
    }

    if (type === "fixed" || type === "FIXED") {
      return "FIXED";
    }

    throw new BadRequestException("Invalid coupon type");
  }

  private validateValue(
    type: "PERCENT" | "FIXED",
    value: number,
  ): void {
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestException("Coupon value must be non-negative");
    }

    if (type === "PERCENT" && value > 100) {
      throw new BadRequestException(
        "Percentage discount cannot exceed 100",
      );
    }
  }

  async findAll() {
    return this.prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { usages: true } },
      },
    });
  }

  async findById(id: number) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
      include: {
        usages: {
          include: { user: true, order: true },
          orderBy: { usedAt: "desc" },
        },
      },
    });

    if (!coupon) {
      throw new NotFoundException("Coupon not found");
    }

    const totalDiscount = coupon.usages.reduce(
      (sum, usage) => sum + usage.discount.toNumber(),
      0,
    );

    return {
      ...coupon,
      _stats: {
        usageCount: coupon.usages.length,
        totalDiscount,
      },
    };
  }

  async findByCode(code: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code },
    });

    if (!coupon) {
      throw new NotFoundException("کد تخفیف پیدا نشد");
    }

    return coupon;
  }

  async validate(
    code: string,
    subtotal: number,
    userId?: number,
    productIds?: number[],
    categoryIds?: number[],
  ) {
    const coupon = await this.findByCode(code);
    const now = new Date();

    if (!coupon.isActive) {
      throw new BadRequestException("	این کد تخفیف غیرفعال است");
    }

    if (coupon.startsAt && now < coupon.startsAt) {
      throw new BadRequestException("	زمان استفاده از این کد هنوز شروع نشده است");
    }

    if (coupon.expiresAt && now > coupon.expiresAt) {
      throw new BadRequestException("	تاریخ اعتبار این کد تخفیف به پایان رسیده است");
    }

    if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
      throw new BadRequestException("	ظرفیت استفاده از این کد تخفیف تکمیل شده است");
    }

    if (!Number.isFinite(subtotal) || subtotal < 0) {
      throw new BadRequestException("	مبلغ سفارش معتبر نیست");
    }

    if (subtotal < coupon.minOrder.toNumber()) {
      throw new BadRequestException(
  `حداقل مبلغ سفارش برای استفاده از این کد تخفیف ${Number(coupon.minOrder).toLocaleString("fa-IR")} ریال است`,
);
    }

    if (
      coupon.maxOrder != null &&
      subtotal > coupon.maxOrder.toNumber()
    ) {
      throw new BadRequestException(
  `حداکثر مبلغ سفارش برای استفاده از این کد تخفیف ${Number(coupon.maxOrder).toLocaleString("fa-IR")} ریال است`,
);
    }

    if (userId !== undefined) {
      const userUsageCount = await this.prisma.couponUsage.count({
        where: {
          couponId: coupon.id,
          userId,
        },
      });

      if (userUsageCount >= coupon.maxUsesPerUser) {
        throw new BadRequestException(
          "این کد تخفیف به حداکثر استفاده مجاز خود رسیده است.",
        );
      }
    }

    const applicableProducts = Array.isArray(coupon.applicableProducts)
      ? (coupon.applicableProducts as number[])
      : [];

    if (applicableProducts.length > 0) {
      const hasMatch =
        productIds?.some((id) => applicableProducts.includes(id)) ?? false;

      if (!hasMatch) {
        throw new BadRequestException(
          "کد تخفیف شامل هیچ‌یک از محصولات موجود در سبد خرید شما نمی‌شود.",
        );
      }
    }

    const applicableCategories = Array.isArray(coupon.applicableCategories)
      ? (coupon.applicableCategories as number[])
      : [];

    if (applicableCategories.length > 0) {
      const hasMatch =
        categoryIds?.some((id) => applicableCategories.includes(id)) ?? false;

      if (!hasMatch) {
        throw new BadRequestException(
          "کد تخفیف شامل هیچ‌یک از دسته‌بندی‌های موجود در سبد خرید شما نمی‌شود.",
        );
      }
    }

    const type = coupon.type as "PERCENT" | "FIXED";
    const value = coupon.value.toNumber();

    this.validateValue(type, value);

    let discount = 0;

    if (type === "PERCENT") {
      discount = (subtotal * value) / 100;

      if (coupon.maxDiscountAmount != null) {
        discount = Math.min(
          discount,
          coupon.maxDiscountAmount.toNumber(),
        );
      }
    } else {
      discount = Math.min(value, subtotal);
    }

    // جلوگیری از تخفیف منفی یا بیشتر از مبلغ سفارش
    discount = Math.max(0, Math.min(discount, subtotal));

    return {
      valid: true,
      discount,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      couponId: coupon.id,
    };
  }

  async create(dto: CreateCouponDto) {
    const code = dto.code.trim();

    if (!code) {
      throw new BadRequestException("کد تخفیف الزامی است");
    }

    const existing = await this.prisma.coupon.findUnique({
      where: { code },
    });

    if (existing) {
      throw new BadRequestException("کد تخفیف از قبل وجود دارد");
    }

    const type = this.normalizeType(dto.type);
    this.validateValue(type, dto.value);

    const minOrder = dto.minOrder ?? 0;
    const maxOrder = dto.maxOrder ?? null;

    if (maxOrder !== null && maxOrder < minOrder) {
      throw new BadRequestException(
        "حداکثر مقدار سفارش نمی‌تواند کمتر از حداقل مقدار سفارش باشد.",
      );
    }

    if (
      dto.startsAt &&
      dto.expiresAt &&
      new Date(dto.expiresAt) < new Date(dto.startsAt)
    ) {
      throw new BadRequestException(
        "تاریخ انقضای کد تخفیف نمی‌تواند پیش از تاریخ شروع آن باشد.",
      );
    }

    return this.prisma.coupon.create({
      data: {
        code,
        type,
        value: dto.value,
        minOrder,
        maxOrder,
        maxUsesPerUser: dto.maxUsesPerUser ?? 1,
        maxUses: dto.maxUses ?? null,
        maxDiscountAmount: dto.maxDiscountAmount ?? null,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        applicableProducts: dto.applicableProducts ?? [],
        applicableCategories: dto.applicableCategories ?? [],
      },
    });
  }

  async update(id: number, dto: UpdateCouponDto) {
    const existing = await this.prisma.coupon.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException("کد تخفیف یافت نشد");
    }

    const data: Record<string, any> = {};

    if (dto.code !== undefined) {
      const code = dto.code.trim();

      if (!code) {
        throw new BadRequestException("کد تخفیف الزامی است");
      }

      const duplicate = await this.prisma.coupon.findFirst({
        where: {
          code,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new BadRequestException("کد تخفیف از قبل وجود دارد");
      }

      data.code = code;
    }

    const finalType =
      dto.type !== undefined
        ? this.normalizeType(dto.type)
        : (existing.type as "PERCENT" | "FIXED");

    const finalValue = dto.value ?? existing.value.toNumber();

    this.validateValue(finalType, finalValue);

    if (dto.type !== undefined) {
      data.type = finalType;
    }

    if (dto.value !== undefined) {
      data.value = dto.value;
    }

    if (dto.minOrder !== undefined) {
      data.minOrder = dto.minOrder;
    }

    if (dto.maxOrder !== undefined) {
      data.maxOrder = dto.maxOrder;
    }

    if (dto.maxUsesPerUser !== undefined) {
      data.maxUsesPerUser = dto.maxUsesPerUser;
    }

    if (dto.maxUses !== undefined) {
      data.maxUses = dto.maxUses;
    }

    if (dto.maxDiscountAmount !== undefined) {
      data.maxDiscountAmount = dto.maxDiscountAmount;
    }

    if (dto.startsAt !== undefined) {
      data.startsAt = dto.startsAt ? new Date(dto.startsAt) : null;
    }

    if (dto.expiresAt !== undefined) {
      data.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    }

    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    if (dto.applicableProducts !== undefined) {
      data.applicableProducts = dto.applicableProducts;
    }

    if (dto.applicableCategories !== undefined) {
      data.applicableCategories = dto.applicableCategories;
    }

    const finalMinOrder =
      dto.minOrder ?? existing.minOrder.toNumber();

    const finalMaxOrder =
      dto.maxOrder !== undefined
        ? dto.maxOrder
        : existing.maxOrder?.toNumber() ?? null;

    if (
      finalMaxOrder !== null &&
      finalMaxOrder < finalMinOrder
    ) {
      throw new BadRequestException(
        "حداکثر مقدار سفارش نمی‌تواند کمتر از حداقل مقدار سفارش باشد.",
      );
    }

    const finalStartsAt =
      dto.startsAt !== undefined
        ? dto.startsAt
          ? new Date(dto.startsAt)
          : null
        : existing.startsAt;

    const finalExpiresAt =
      dto.expiresAt !== undefined
        ? dto.expiresAt
          ? new Date(dto.expiresAt)
          : null
        : existing.expiresAt;

    if (
      finalStartsAt &&
      finalExpiresAt &&
      finalExpiresAt < finalStartsAt
    ) {
      throw new BadRequestException(
        "تاریخ انقضای کد تخفیف نمی‌تواند پیش از تاریخ شروع آن باشد.",
      );
    }

    return this.prisma.coupon.update({
      where: { id },
      data,
    });
  }

  async remove(id: number) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
    });

    if (!coupon) {
      throw new NotFoundException("کد تخفیف یافت نشد.");
    }

    return this.prisma.coupon.delete({
      where: { id },
    });
  }

  async getStats(id: number) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id },
      include: {
        _count: { select: { usages: true } },
        usages: {
          take: 20,
          orderBy: { usedAt: "desc" },
          include: {
            user: { select: { id: true, name: true, email: true } },
            order: { select: { id: true, orderNumber: true } },
          },
        },
      },
    });

    if (!coupon) {
      throw new NotFoundException("کد تخفیف یافت نشد");
    }

    const aggregation = await this.prisma.couponUsage.aggregate({
      where: { couponId: id },
      _sum: { discount: true },
    });

    return {
      totalUsages: coupon._count.usages,
      totalDiscount: aggregation._sum.discount ?? 0,
      usages: coupon.usages.map((usage) => ({
        id: usage.id,
        discount: usage.discount,
        usedAt: usage.usedAt,
        user: { name: usage.user.name },
        order: { orderNumber: usage.order.orderNumber },
      })),
    };
  }
}
