import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { isValidIranLocation } from "@atlas-shop/shared-types";
import { CouponsService } from "../coupons/coupons.service";
import { NotificationsService } from "../notifications/notifications.service";
import { EmailService } from "../email/email.service";
import { CreateOrderDto, UpdateOrderStatusDto } from "./dto/create-order.dto";
import { ShippingService } from "../shipping/shipping.service";
import { SmsService } from "../sms/sms.service";
import { NotificationTemplatesService } from "../notification-templates/notification-templates.service";
import { BaleBotService } from "../support-chat/bale-bot.service";
import { CustomerClubService } from "../customer-club/customer-club.service";
import { SiteConfigService } from "../site-config/site-config.service";
import { calculateProductPrice } from "@atlas-shop/shared-types";
import { InventoryService } from "../inventory/inventory.service";
import { PaymentsService } from "../payments/payments.service";
@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly siteConfigService: SiteConfigService,
    private readonly baleBot: BaleBotService,
    private prisma: PrismaService,
    private couponsService: CouponsService,
    private notificationsService: NotificationsService,
    private emailService: EmailService,
    private shippingService: ShippingService,
    private smsService: SmsService,
    private readonly notificationTemplatesService: NotificationTemplatesService,
    private readonly customerClubService: CustomerClubService,
    private readonly inventoryService: InventoryService,
    private readonly paymentsService: PaymentsService,
  ) {}



  private async sendOrderSms(
  type: string,
  phone: string,
  vars: Record<string, string | number>,
) {
  try {
    const settings =
      await this.notificationTemplatesService.getSmsSettings(type);

    if (!settings) return;

    if (settings.bodyId) {
      await this.smsService.sendMelipayamakPattern(
        phone,
        settings.bodyId,
        this.getPatternTokens(settings.smsTemplate || "", vars)
      );
      return;
    }

    if (settings.smsTemplate) {
  const message = await this.notificationTemplatesService.renderSms(
    type,
    vars,
  );

  if (message) {
    await this.smsService.sendRaw(phone, message);
  }
}
  } catch (error) {
    this.logger.error(
      `Order SMS failed. Template: ${type}`,
      error instanceof Error ? error.stack : String(error),
    );
  }
}

private getPatternTokens(
  template: string,
  vars: Record<string, string | number>,
): string[] {
  const matches = template.match(/\{([a-zA-Z0-9_]+)\}/g) || [];

  const uniqueVariables = [...new Set(
    matches.map((match) => match.slice(1, -1)),
  )];

  return uniqueVariables.map((key) => {
    const value = vars[key];
    return value !== undefined && value !== null ? String(value) : "";
  });
}

  async create(userId: number, dto: CreateOrderDto) {
    if (!dto.agreedToTerms) {
      throw new BadRequestException("باید قوانین و مقررات را تأیید کنید");
    }

    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });

    if (products.length !== dto.items.length) {
      throw new BadRequestException("Some products not found or inactive");
    }

    let subtotal = 0;
    let totalWeight = 0;

    const orderItems: any[] = [];

    // اطلاعات داخلی برای محاسبه مالیات و تخصیص کوپن
    const pricingRows: Array<{
      total: number;
      taxPercent: number;
    }> = [];

    const now = new Date();

    // Phase 1: validate prices and stock (outside transaction)
    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId)!;

      totalWeight += (product.weight ?? 0) * item.quantity;

      if (
        product.accountingPrice == null ||
        product.accountingTaxPercent == null
      ) {
        throw new BadRequestException(
          `اطلاعات قیمت حسابداری یا مالیات محصول "${product.title}" ثبت نشده است`,
        );
      }

      const taxPercent = Number(product.accountingTaxPercent);

      if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
        throw new BadRequestException(
          `درصد مالیات محصول "${product.title}" معتبر نیست`,
        );
      }

      let stock = product.stock;
      let variantName: string | null = null;
      let description: string | null = null;

      let price: any;
      let basePrice: any;
      let rowTotal: number;

      if (item.variantId) {
        // منطق قیمت‌گذاری Variant حفظ شده است.
        const discountValid =
          product.salePrice != null &&
          Number(product.salePrice) < Number(product.price) &&
          (!product.discountStartAt || product.discountStartAt <= now) &&
          (!product.discountEndAt || product.discountEndAt >= now);

        price =
          discountValid && product.salePrice != null
            ? product.salePrice
            : product.price;

        basePrice = product.accountingPrice;

        const variant = await this.prisma.productVariant.findUnique({
          where: { id: item.variantId },
        });

        if (!variant || variant.productId !== product.id || !variant.isActive) {
          throw new BadRequestException(
            `Variant #${item.variantId} not found for "${product.title}"`,
          );
        }

        if (variant.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for variant "${variant.name}" of "${product.title}"`,
          );
        }

        if (variant.price != null) {
          price = variant.price;
        }

        stock = variant.stock;
        variantName = variant.name;

        if (variant.colorCode != null && variant.sizeCode != null) {
          description = `${variant.colorCode}-${variant.sizeCode}`;
        }

        rowTotal = price.toNumber() * item.quantity;
      } else {
        if (
          product.accountingPrice == null ||
          product.accountingTaxPercent == null
        ) {
          throw new BadRequestException(
            `اطلاعات قیمت حسابداری یا مالیات محصول "${product.title}" ثبت نشده است`,
          );
        }
        // قیمت‌گذاری محصولات عادی با تابع مشترک
        let calculated: ReturnType<typeof calculateProductPrice>;

        try {
          calculated = calculateProductPrice(
            {
              accountingPrice: product.accountingPrice.toString(),
              accountingTaxPercent: product.accountingTaxPercent.toString(),
              discountPercent: Number(product.discountPercent ?? 0),
              discountStartAt: product.discountStartAt,
              discountEndAt: product.discountEndAt,
            },
            now,
          );
        } catch (error) {
          const errorCode =
            error instanceof Error ? error.message : "INVALID_PRODUCT_PRICE";

          throw new BadRequestException(
            `${errorCode}: اطلاعات قیمت‌گذاری محصول "${product.title}" معتبر نیست`,
          );
        }

        basePrice = calculated.basePrice;
        price = calculated.taxableAmount;
        rowTotal = calculated.taxableAmount * item.quantity;
      }

      if (stock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for "${product.title}"`,
        );
      }

      subtotal += rowTotal;

      orderItems.push({
        productId: product.id,
        variantId: item.variantId || null,
        variantName,
        description,
        quantity: item.quantity,
        price,
        basePrice,
        total: rowTotal,
      });

      pricingRows.push({
        total: rowTotal,
        taxPercent,
      });
    }

    let discount = 0;
    let couponId: number | null = null;

    if (dto.couponCode) {
      const orderProductIds = dto.items.map((i) => i.productId);
      const orderCategoryIds = [
        ...new Set(products.map((p) => p.categoryId).filter(Boolean)),
      ] as number[];
      const result = await this.couponsService.validate(
        dto.couponCode,
        subtotal,
        userId,
        orderProductIds,
        orderCategoryIds,
      );
      discount = Math.round(result.discount);
      couponId = result.couponId;
    }
    discount = Math.max(0, Math.min(discount, subtotal));
    const shopSettings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
    });
    const minOrderAmount = shopSettings?.minOrderAmount?.toNumber() || 0;
    if (minOrderAmount > 0 && subtotal - discount < minOrderAmount) {
      throw new BadRequestException(
        `حداقل مبلغ سفارش ${minOrderAmount.toLocaleString("fa-IR")} ریال است`,
      );
    }

    if (!dto.addressId) {
      throw new BadRequestException("انتخاب آدرس برای ثبت سفارش الزامی است");
    }

    const address = await this.prisma.address.findFirst({
      where: {
        id: dto.addressId,
        userId,
      },
    });

    if (!address) {
      throw new BadRequestException("آدرس انتخاب‌شده پیدا نشد");
    }

    if (!isValidIranLocation(address.province, address.city)) {
      throw new BadRequestException("استان یا شهر آدرس معتبر نیست");
    }

    const provinceRate = await this.prisma.provinceShippingRate.findUnique({
      where: {
        province: address.province,
      },
    });

    // نبودن رکورد تعرفه به معنی پس‌کرایه نیست؛
    // ابتدا باید تعرفه استان در پنل مدیریت ثبت شده باشد.
    if (!provinceRate) {
      throw new BadRequestException(
        "تعرفه ارسال برای استان انتخاب‌شده تنظیم نشده است",
      );
    }

    // نرخ هر کیلوگرم، یک تنظیم مشترک برای تمام استان‌ها است.
    const storedWeightCost = await this.siteConfigService.get(
      "shipping_weight_cost",
    );

    const globalWeightCost = Number(storedWeightCost);

    if (!Number.isSafeInteger(globalWeightCost) || globalWeightCost < 0) {
      throw new BadRequestException("نرخ سراسری هزینه وزن معتبر نیست");
    }

    // محاسبه وزن دقیقاً با روش سیستم قدیمی
    const weightShippingCost = Math.ceil(totalWeight / 1000) * globalWeightCost;

    // هزینه نهایی ارسال = تعرفه استان + هزینه وزن
    const shippingCost = provinceRate.price.toNumber() + weightShippingCost;

    // استان فعال: پرداخت هزینه ارسال همراه سفارش
    // استان غیرفعال: پس‌کرایه هنگام تحویل
    const shippingPaymentType = provinceRate.isActive
      ? "PREPAID"
      : "CASH_ON_DELIVERY";

    const payableShippingCost =
      shippingPaymentType === "PREPAID" ? shippingCost : 0;

    // تخصیص تناسبی تخفیف کوپن به ردیف‌های سفارش
    const couponAllocations = pricingRows.map(() => 0);

    if (discount > 0 && subtotal > 0) {
      const remainders: Array<{
        index: number;
        remainder: number;
      }> = [];

      let allocatedTotal = 0;

      pricingRows.forEach((row, index) => {
        const exactShare = (discount * row.total) / subtotal;
        const floorShare = Math.floor(exactShare);

        couponAllocations[index] = floorShare;
        allocatedTotal += floorShare;

        remainders.push({
          index,
          remainder: exactShare - floorShare,
        });
      });

      // توزیع باقیمانده ریال‌ها بر اساس بزرگ‌ترین کسر
      let remaining = discount - allocatedTotal;

      remainders.sort((a, b) => b.remainder - a.remainder);

      for (const entry of remainders) {
        if (remaining <= 0) break;

        if (couponAllocations[entry.index] < pricingRows[entry.index].total) {
          couponAllocations[entry.index]++;
          remaining--;
        }
      }

      if (remaining !== 0) {
        throw new BadRequestException("تخصیص تخفیف کوپن با خطا مواجه شد");
      }
    }

    // محاسبه مالیات مستقل برای هر ردیف پس از تخفیف کوپن
    let tax = 0;

    pricingRows.forEach((row, index) => {
      const rowTaxableAmount = row.total - couponAllocations[index];

      tax += Math.round((rowTaxableAmount * row.taxPercent) / 100);
    });

    // مبلغ مشمول پرداخت پس از تخفیف کوپن
    const taxableAmount = Math.max(0, subtotal - discount);

    // مبلغ نهایی سفارش
    const total = taxableAmount + tax + payableShippingCost;

    // Handle wallet payment
  let walletAmount = 0;

if (dto.useWallet) {
  const walletPaymentEnabled =
    (await this.siteConfigService.get("wallet_payment")) !== "false";

  if (!walletPaymentEnabled) {
    throw new BadRequestException(
      "پرداخت با کیف پول در حال حاضر غیرفعال است",
    );
  }

  const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
      if (wallet && wallet.balance.greaterThan(0)) {
        walletAmount = Math.min(wallet.balance.toNumber(), total);
      }
    }

    const orderNumber =
      "ORD-" +
      Date.now() +
      "-" +
      Math.random().toString(36).substring(2, 6).toUpperCase();

    // Phase 2: atomic order creation + stock decrement + wallet
    const order = await this.prisma.$transaction(async (tx) => {
      // Serialize order creation with Customer Club send startup.
      await tx.$queryRaw`
  SELECT "id"
  FROM "User"
  WHERE "id" = ${userId}
  FOR UPDATE
`;


      // Deduct from wallet if applicable
      if (walletAmount > 0) {
        await tx.wallet.update({
          where: { userId },
          data: { balance: { decrement: walletAmount } },
        });
        const wallet = await tx.wallet.findUnique({ where: { userId } });
        await tx.walletTransaction.create({
          data: {
            walletId: wallet!.id,
            amount: -walletAmount,
            type: "PAYMENT",
            description: "پرداخت سفارش",
            refType: "order",
            balanceAfter: wallet!.balance,
          },
        });
      }

      // Create order
      const created = await tx.order.create({
        data: {
          shippingPaymentType,
          orderNumber,
          subtotal,
          shippingCost,
          taxAmount: tax,
          discount,
          total,
          paymentMethod: dto.paymentMethod || "zarinpal",
          paymentStatus: walletAmount >= total ? "PAID" : "UNPAID",
          shippingMethod: null,
          addressId: address.id,
          notes: dto.notes,
          userId,
          items: { create: orderItems },
          ...(walletAmount >= total
            ? { paidAt: new Date(), status: "PAID" }
            : {}),
        },
        include: { items: { include: { product: true } } },
      });

      // کسر موجودی فقط در صورت پرداخت کامل با کیف پول
if (walletAmount >= total) {
  await this.inventoryService.deductOrderStock(tx, created.id, userId);
}

      // Coupon usage
      if (couponId) {
        await tx.coupon.update({
          where: { id: couponId },
          data: {
            usedCount: { increment: 1 },
            totalDiscount: { increment: discount },
          },
        });
        await tx.couponUsage.create({
          data: { couponId, userId, orderId: created.id, discount },
        });
      }

      return created;
    });

    // Clear cart items for these products
    await this.prisma.cartItem.deleteMany({
      where: {
        userId,
        productId: { in: productIds },
      },
    });

    await this.customerClubService.cancelAbandonedCartRemindersAfterOrder(
      userId,
    );

    // Send notifications
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      await this.notificationsService.create(
        userId,
        "order_confirmed",
        `سفارش ${orderNumber} ثبت شد ✅`,
        `سفارش شما با مبلغ ${total.toLocaleString("fa-IR")} ریال ثبت و در انتظار پرداخت است.`,
        `/orders/${order.id}`,
        { orderNumber, amount: total, userName: user.name },
      );
      if (user.email) {
        this.emailService
          .sendOrderConfirmation(user.email, orderNumber, user.name, total)
          .catch((err) => this.logger.warn("Email send failed", err.message));
      }
    }
    // Send order SMS without affecting the successfully created order.
    // Send order SMS from the admin-managed template.
   if (user?.phone) {
  await this.sendOrderSms("order_confirmed", user.phone, {
    orderNumber: String(orderNumber),
    amount: String(Math.round(total)),
    userName: user.name ?? "",
  });
}


    return order;
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    status?: string;
    userId?: number;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.userId) where.userId = query.userId;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, name: true, email: true, family: true } },
          items: {
            include: {
              product: { select: { id: true, title: true, slug: true } },
              variant: { select: { id: true, name: true } },
            },
          },
          _count: { select: { payments: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: number, userId?: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, family:true } },
        items: {
          include: {
            product: true,
            variant: { select: { id: true, name: true } },
          },
        },
        payments: true,
        address: true,
      },
    });

    if (!order) throw new NotFoundException("Order not found");
    if (userId && order.userId !== userId)
      throw new ForbiddenException("Access denied");

    const firstOnlinePayment = order.payments
      .filter((payment) =>
        ["zarinpal", "zibal"].includes(
          (payment.gateway ?? "").toLowerCase(),
        ),
      )
      .sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      )[0];

    const retryExpiresAt = firstOnlinePayment
      ? new Date(
          firstOnlinePayment.createdAt.getTime() + 10 * 60 * 1000,
        ).toISOString()
      : null;

    return {
  ...order,
  retryExpiresAt,
  serverNow: new Date().toISOString(),
};
  }

async expireUnpaidOnlineOrders(batchSize = 100): Promise<number> {
  const cutoff = new Date(Date.now() - 10 * 60 * 1000);

  const orders = await this.prisma.order.findMany({
    where: {
      status: { in: ["PENDING", "CONFIRMED"] },
      paymentStatus: "UNPAID",
      payments: {
        some: {
          gateway: { in: ["zarinpal", "zibal"] },
          createdAt: { lte: cutoff },
        },
      },
    },
    select: { id: true },
    orderBy: { createdAt: "asc" },
    take: batchSize,
  });

  let cancelledCount = 0;

  for (const candidate of orders) {
    try {
      const order = await this.prisma.order.findUnique({
        where: { id: candidate.id },
        include: {
          payments: {
            where: {
              gateway: { in: ["zarinpal", "zibal"] },
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          },
        },
      });

      if (
        !order ||
        order.paymentStatus !== "UNPAID" ||
        !["PENDING", "CONFIRMED"].includes(order.status)
      ) {
        continue;
      }

      const firstPayment = order.payments[0];

      if (
        !firstPayment ||
        firstPayment.createdAt.getTime() > cutoff.getTime()
      ) {
        continue;
      }

      let allFailed = true;

      for (const payment of order.payments) {
        const check = await this.paymentsService.recheckPayment(payment.id);

        if (check.success) {
          allFailed = false;
          break;
        }

        if (check.failed !== true) {
          allFailed = false;
          break;
        }
      }

      if (!allFailed) continue;

      const cancelled = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`
          SELECT "id"
          FROM "Order"
          WHERE "id" = ${order.id}
          FOR UPDATE
        `;

        const current = await tx.order.findUnique({
          where: { id: order.id },
          include: {
            items: true,
            payments: {
              where: {
                gateway: { in: ["zarinpal", "zibal"] },
              },
            },
          },
        });

        if (
          !current ||
          current.paymentStatus !== "UNPAID" ||
          !["PENDING", "CONFIRMED"].includes(current.status)
        ) {
          return false;
        }

        const first = current.payments.reduce<{
          createdAt: Date;
        } | null>((earliest, payment) => {
          if (
            !earliest ||
            payment.createdAt.getTime() < earliest.createdAt.getTime()
          ) {
            return payment;
          }
          return earliest;
        }, null);

        if (!first || first.createdAt.getTime() > cutoff.getTime()) {
          return false;
        }

        // تمام پرداخت‌ها باید واقعاً شکست‌خورده باشند.
        if (
          current.payments.length === 0 ||
          current.payments.some((p) => p.status !== "FAILED")
        ) {
          return false;
        }

        const updated = await tx.order.updateMany({
          where: {
            id: current.id,
            status: { in: ["PENDING", "CONFIRMED"] },
            paymentStatus: "UNPAID",
          },
          data: {
            status: "CANCELLED",
          },
        });

        if (updated.count !== 1) return false;

        // فقط در صورت کسر قبلی، موجودی برگردانده می‌شود.
        if (current.stockDeductedAt) {
          for (const item of current.items) {
            const product = await tx.product.findUnique({
              where: { id: item.productId },
              select: {
                id: true,
                trackVariantStock: true,
              },
            });

            if (!product) {
              throw new BadRequestException(
                `Product not found: ${item.productId}`,
              );
            }

            let stockAfter: number;

            if (product.trackVariantStock) {
              if (!item.variantId) {
                throw new BadRequestException(
                  `Variant required for product ${item.productId}`,
                );
              }

              const variant = await tx.productVariant.findFirst({
                where: {
                  id: item.variantId,
                  productId: item.productId,
                },
                select: { id: true },
              });

              if (!variant) {
                throw new BadRequestException(
                  `Variant ${item.variantId} not found`,
                );
              }

              await tx.productVariant.update({
                where: { id: variant.id },
                data: {
                  stock: { increment: item.quantity },
                },
              });

              const aggregate = await tx.productVariant.aggregate({
                where: { productId: item.productId },
                _sum: { stock: true },
              });

              stockAfter = Number(aggregate._sum.stock ?? 0);

              await tx.product.update({
                where: { id: item.productId },
                data: { stock: stockAfter },
              });
            } else {
              const updatedProduct = await tx.product.update({
                where: { id: item.productId },
                data: {
                  stock: { increment: item.quantity },
                },
                select: { stock: true },
              });

              stockAfter = updatedProduct.stock;
            }

            await tx.stockMovement.create({
              data: {
                type: "IN",
                quantity: item.quantity,
                reason: "لغو سفارش",
                stockAfter,
                productId: item.productId,
                variantId: item.variantId || null,
                orderId: current.id,
                createdBy: current.userId,
              },
            });
          }

          await tx.order.update({
            where: { id: current.id },
            data: { stockDeductedAt: null },
          });
        }

        return true;
      });

      if (!cancelled) continue;

      cancelledCount++;

      const user = await this.prisma.user.findUnique({
        where: { id: order.userId },
      });

      if (!user) continue;

      await this.notificationsService.create(
        order.userId,
        "order_cancelled",
        "لغو شده ❌",
        `سفارش ${order.orderNumber} به دلیل عدم تکمیل پرداخت لغو شد.`,
        `/orders/${order.id}`,
        {
          orderNumber: order.orderNumber,
          status: "CANCELLED",
          statusLabel: "لغو شده",
          amount: order.total.toNumber(),
          userName: user.name || "",
        },
      );

      if (user.email) {
        this.emailService
          .sendOrderStatusUpdate(
            user.email,
            order.orderNumber,
            "CANCELLED",
            user.name,
          )
          .catch((err) =>
            this.logger.warn("Email send failed", err.message),
          );
      }

      if (user.phone) {
        await this.sendOrderSms("order_cancelled", user.phone, {
          orderNumber: String(order.orderNumber),
          amount: String(Math.round(order.total.toNumber())),
          userName: user.name ?? "",
          status: "CANCELLED",
          trackingCode: "",
          statusLabel: "لغو شده",
        });
      }
    } catch (error) {
      this.logger.error(
        `Payment expiry check failed for order ${candidate.id}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  return cancelledCount;
}

  async findByOrderNumber(orderNumber: string) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      include: { items: { include: { product: true } }, payments: true },
    });

    if (!order) throw new NotFoundException("Order not found");
    return order;
  }

  private static readonly VALID_TRANSITIONS: Record<string, string[]> = {
    PENDING: ["PAID", "CONFIRMED", "CANCELLED"],
    PAID: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PROCESSING", "CANCELLED"],
    PROCESSING: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
  };

  async updateStatus(id: number, dto: UpdateOrderStatusDto, userId?: number) {
    const order = await this.findById(id);
    const nextStatus = dto.status.toUpperCase();

    if (order.status === nextStatus) return order;

    const allowed = OrdersService.VALID_TRANSITIONS[order.status];
    if (!allowed || !allowed.includes(nextStatus)) {
      throw new BadRequestException(
        `Cannot change status from "${order.status}" to "${nextStatus}". Allowed: ${allowed?.join(", ") || "none"}`,
      );
    }

    if (
      order.status === "PENDING" &&
      nextStatus === "CONFIRMED" &&
      order.paymentMethod?.toLowerCase() !== "cod"
    ) {
      throw new BadRequestException(
        "ابتدا باید پرداخت سفارش با موفقیت انجام شود.",
      );
    }

    if (
      nextStatus === "SHIPPED" &&
      !dto.trackingCode?.trim() &&
      !order.trackingCode &&
      !dto.allowWithoutTrackingCode
    ) {
      throw new BadRequestException(
        "کد رهگیری الزامی میباشد در غیر اینصورت ارسال بدون کد رهگیری را فعال کنید.",
      );
    }

    const updateData: any = { status: nextStatus };
    if (nextStatus === "PAID") {
      updateData.paymentStatus = "PAID";
      updateData.paidAt = new Date();
    }

    if (dto.trackingCode) {
      updateData.trackingCode = dto.trackingCode;
    }

    if (nextStatus === "DELIVERED") {
      updateData.deliveredAt = new Date();
    }



// Update status and restore stock atomically.
const updated = await this.prisma.$transaction(async (tx) => {
  // قفل سفارش برای جلوگیری از اجرای هم‌زمان تغییر وضعیت
  await tx.$queryRaw`
    SELECT "id" FROM "Order" WHERE "id" = ${id} FOR UPDATE
  `;

  const currentOrder = await tx.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!currentOrder) {
    throw new BadRequestException("Order not found");
  }

  if (currentOrder.status !== order.status) {
    throw new BadRequestException(
      "وضعیت سفارش تغییر کرده است؛ صفحه را تازه‌سازی و دوباره بررسی کنید.",
    );
  }

  // اگر سفارش به وضعیت پرداخت‌شده تغییر می‌کند، موجودی را کسر کن
  if (nextStatus === "PAID") {
    await this.inventoryService.deductOrderStock(tx, id, currentOrder.userId);
  }

  const statusChanged = await tx.order.updateMany({
    where: {
      id,
      status: currentOrder.status,
    },
    data: updateData,
  });

  if (statusChanged.count !== 1) {
    throw new BadRequestException(
      "وضعیت سفارش تغییر کرده است؛ صفحه را تازه‌سازی و دوباره بررسی کنید.",
    );
  }

  // فقط اگر قبلاً موجودی کسر شده باشد، آن را برگردان
  if (
    nextStatus === "CANCELLED" &&
    currentOrder.status !== "CANCELLED" &&
    currentOrder.stockDeductedAt
  ) {
    for (const item of currentOrder.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: {
          id: true,
          trackVariantStock: true,
        },
      });

      if (!product) {
        throw new BadRequestException(
          `Product not found: ${item.productId}`,
        );
      }

      let stockAfter: number;

      if (product.trackVariantStock) {
        if (!item.variantId) {
          throw new BadRequestException(
            `Variant is required to restore stock for product ${item.productId}`,
          );
        }

        const variant = await tx.productVariant.findFirst({
          where: {
            id: item.variantId,
            productId: item.productId,
          },
          select: { id: true },
        });

        if (!variant) {
          throw new BadRequestException(
            `Variant ${item.variantId} not found for product ${item.productId}`,
          );
        }

        await tx.productVariant.update({
          where: { id: variant.id },
          data: {
            stock: { increment: item.quantity },
          },
        });

        const variantStock = await tx.productVariant.aggregate({
          where: { productId: item.productId },
          _sum: { stock: true },
        });

        stockAfter = Number(variantStock._sum.stock ?? 0);

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: stockAfter },
        });
      } else {
        const updatedProduct = await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
          },
          select: { stock: true },
        });

        stockAfter = updatedProduct.stock;
      }

      await tx.stockMovement.create({
        data: {
          type: "IN",
          quantity: item.quantity,
          reason: "لغو سفارش",
          stockAfter,
          productId: item.productId,
          variantId: item.variantId || null,
          orderId: currentOrder.id,
          createdBy: userId || currentOrder.userId,
        },
      });
    }

    // ثبت بازگشت موجودی برای جلوگیری از بازگشت دوباره
    await tx.order.update({
      where: { id },
      data: { stockDeductedAt: null },
    });
  }

  const result = await tx.order.findUnique({
    where: { id },
  });

  if (!result) {
    throw new BadRequestException("Order not found");
  }

  return result;
});


    // Notifications are intentionally outside the stock transaction.
    const orderUser = await this.prisma.user.findUnique({
      where: { id: order.userId },
    });

    if (orderUser) {
      const statusMessages: Record<string, string> = {
        CONFIRMED: "تأیید شده ✅",
        PROCESSING: "در حال آماده سازی 📦",
        SHIPPED: "شما ارسال شده 🚚",
        DELIVERED: "تحویل داده شده 🎉",
        CANCELLED: "لغو شده ❌",
      };

      const notifTitle =
        statusMessages[nextStatus] || `وضعیت سفارش به ${nextStatus} تغییر کرد`;

      const statusLabel =
        statusMessages[nextStatus]?.replace(/[✅❌↩️🔔]/g, "").trim() ||
        nextStatus;

      const hasTrackingCode =
  nextStatus === "SHIPPED" && Boolean(updated.trackingCode?.trim());

const notifType =
  nextStatus === "CANCELLED"
    ? "order_cancelled"
    : hasTrackingCode
      ? "order_shipped"
      : "order_status_change";

      await this.notificationsService.create(
        order.userId,
        notifType,
        notifTitle,
        `وضعیت سفارش ${order.orderNumber} به‌روز شد.`,
        `/orders/${order.id}`,
        {
          orderNumber: order.orderNumber,
          status: nextStatus,
          statusLabel,
          amount: order.total.toNumber(),
          trackingCode: updated.trackingCode || "",
          userName: orderUser.name || "",
        },
      );

      if (orderUser.email && nextStatus !== "PENDING") {
        this.emailService
          .sendOrderStatusUpdate(
            orderUser.email,
            order.orderNumber,
            nextStatus,
            orderUser.name,
          )
          .catch((err) => this.logger.warn("Email send failed", err.message));
      }

      if (orderUser.phone && nextStatus !== "PENDING") {
  const smsTemplateType =
    nextStatus === "CANCELLED"
      ? "order_cancelled"
      : hasTrackingCode
        ? "order_shipped"
        : "order_status_change";

  await this.sendOrderSms(smsTemplateType, orderUser.phone, {
    orderNumber: String(order.orderNumber),
    amount: String(Math.round(order.total.toNumber())),
    userName: orderUser.name ?? "",
    status: nextStatus,
    trackingCode: updated.trackingCode || "",
    statusLabel,
  });
}
    }

    return updated;
  }

  async cancel(id: number, userId: number) {
    const order = await this.findById(id, userId);
    const cancellable = ["PENDING", "CONFIRMED"];
    if (!cancellable.includes(order.status)) {
      throw new BadRequestException("Order cannot be cancelled at this stage");
    }
    return this.updateStatus(id, { status: "CANCELLED" }, userId);
  }

  async getUserOrders(userId: number, page = 1, limit = 20) {
    return this.findAll({ userId, page, limit });
  }

  async payOrder(orderId: number, paymentMethod: string) {
    const order = await this.prisma.order.findUnique({
      where: {
        id: orderId,
      },
    });

    if (!order) {
      throw new NotFoundException("سفارش پیدا نشد");
    }

    if (order.paymentStatus === "PAID") {
      return {
        success: true,
        alreadyPaid: true,
        paid: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
      };
    }

    const settings = await this.prisma.siteConfig.findMany({
      where: {
        key: {
          in: [
            "test_payment",
            "zarinpal_code_hesab_jari",
            "wallet_code_hesab_jari",
            "cash_on_delivery",
            "wallet_payment",
          ],
        },
      },
    });

    const settingMap = Object.fromEntries(
      settings.map((item) => [item.key, item.value]),
    );

    // =========================
    // پرداخت در محل
    // =========================



if (paymentMethod === "COD") {
  if (settingMap.cash_on_delivery === "false") {
    throw new BadRequestException("پرداخت در محل فعال نیست");
  }

  const updatedOrder = await this.prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT "id" FROM "Order"
      WHERE "id" = ${orderId}
      FOR UPDATE
    `;

    const currentOrder = await tx.order.findUnique({
      where: { id: orderId },
    });

    if (!currentOrder) {
      throw new NotFoundException("سفارش پیدا نشد");
    }

    if (currentOrder.status === "CANCELLED") {
      throw new BadRequestException("سفارش لغو شده است");
    }

    if (currentOrder.paymentStatus === "PAID") {
      throw new BadRequestException("سفارش قبلاً پرداخت شده است");
    }

    await this.inventoryService.deductOrderStock(
      tx,
      currentOrder.id,
      currentOrder.userId,
    );

    return tx.order.update({
      where: { id: currentOrder.id },
      data: {
        paymentMethod: "COD",
        paymentType: "COD",
        paymentStatus: "UNPAID",
        codeHesabJari: null,
      },
    });
  });

    // ارسال اعلان سفارش پرداخت در محل در بله
  try {
    const shopSettings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
      select: { baleOrderNotifications: true },
    });

    if (shopSettings?.baleOrderNotifications) {
      const adminChatIds = this.baleBot.getAdminChatIds();

      if (adminChatIds.length > 0) {
        const orderForNotification = await this.prisma.order.findUnique({
          where: { id: updatedOrder.id },
          include: {
            items: {
              include: {
                product: {
                  select: { title: true },
                },
              },
            },
          },
        });

        if (orderForNotification) {
          const orderItemsText = orderForNotification.items.length
            ? orderForNotification.items
                .map((item, index) => {
                  const variant = item.variantName
                    ? ` (${item.variantName})`
                    : "";

                  return `${index + 1}. ${item.product.title}${variant} — تعداد: ${item.quantity}`;
                })
                .join("\n")
            : "اقلام سفارش ثبت نشده است";

          const message = [
            "🛍 سفارش جدید با پرداخت در محل",
            "",
            `شماره سفارش: ${updatedOrder.orderNumber}`,
            `مبلغ کل: ${Number(updatedOrder.total).toLocaleString("fa-IR")} تومان`,
            "",
            "اقلام سفارش:",
            orderItemsText,
            "",
            "روش پرداخت: پرداخت در محل",
            "وضعیت پرداخت: پرداخت نشده",
          ].join("\n");

          await Promise.all(
            adminChatIds.map((chatId) =>
              this.baleBot.sendText(chatId, message).catch((error) => {
                this.logger.warn(
                  `Bale COD notification failed for chat ${chatId}`,
                  error instanceof Error ? error.message : String(error),
                );
              }),
            ),
          );
        }
      }
    }
  } catch (error) {
    this.logger.warn(
      "Bale COD notification process failed",
      error instanceof Error ? error.message : String(error),
    );
  }

  return {
    success: true,
    paid: false,
    paymentType: "COD",
    orderId: updatedOrder.id,
    orderNumber: updatedOrder.orderNumber,
  };
}


    // =========================
    // پرداخت تستی
    // =========================



  const updatedOrder = await this.prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT "id" FROM "Order"
      WHERE "id" = ${orderId}
      FOR UPDATE
    `;

    const currentOrder = await tx.order.findUnique({
      where: { id: orderId },
    });

    if (!currentOrder) {
      throw new NotFoundException("سفارش پیدا نشد");
    }

    if (currentOrder.status === "CANCELLED") {
      throw new BadRequestException("سفارش لغو شده است");
    }

    if (currentOrder.paymentStatus === "PAID") {
      throw new BadRequestException("سفارش قبلاً پرداخت شده است");
    }

    await this.inventoryService.deductOrderStock(
      tx,
      currentOrder.id,
      currentOrder.userId,
    );
const codeHesabJari = updatedOrder.codeHesabJari;
    return tx.order.update({
      where: { id: currentOrder.id },
      data: {
        paymentMethod: "TEST",
        paymentType: "ONLINE",
        paymentStatus: "PAID",
        codeHesabJari,
        paidAt: new Date(),
      },
    });
  });



    // =========================
    // درگاه واقعی
    // =========================

    if (paymentMethod === "ZARINPAL") {
      throw new BadRequestException("درگاه زرین‌پال هنوز تنظیم نشده است");
    }

    throw new BadRequestException("روش پرداخت نامعتبر است");
  }
}
