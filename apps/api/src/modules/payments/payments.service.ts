import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ServiceUnavailableException,
  Logger,
} from "@nestjs/common";
import * as crypto from "node:crypto";
import { PrismaService } from "../../common/prisma.service";
import { EncryptionService } from "../settings/encryption.service";
import { randomUUID } from "node:crypto";
import { NotificationsService } from "../notifications/notifications.service";
import { EmailService } from "../email/email.service";
import { SmsService } from "../sms/sms.service";
import { NotificationTemplatesService } from "../notification-templates/notification-templates.service";
import { BaleBotService } from "../support-chat/bale-bot.service";
import { InventoryService } from "../inventory/inventory.service";

const ZARINPAL_API = "https://api.zarinpal.com/pg/v4";
class GatewayRequestRejectedError extends ServiceUnavailableException {}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  createPaymentResultToken(paymentId: number): string {
    const secret = process.env.PAYMENT_RESULT_SECRET;

    if (!secret || secret.length < 64) {
      throw new ServiceUnavailableException(
        "Payment result secret is not configured",
      );
    }

    const payload = Buffer.from(
      JSON.stringify({
        paymentId,
        expiresAt: Date.now() + 10 * 60 * 1000,
      }),
    ).toString("base64url");

    const signature = crypto
      .createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    return `${payload}.${signature}`;
  }

  private verifyPaymentResultToken(token: string): number {
    const secret = process.env.PAYMENT_RESULT_SECRET;

    if (!secret || secret.length < 64) {
      throw new ServiceUnavailableException(
        "Payment result secret is not configured",
      );
    }

    const parts = token.split(".");

    if (parts.length !== 2) {
      throw new BadRequestException("Invalid payment result token");
    }

    const [payload, signature] = parts;

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(payload)
      .digest();

    let receivedSignature: Buffer;

    try {
      receivedSignature = Buffer.from(signature, "base64url");
    } catch {
      throw new BadRequestException("Invalid payment result token");
    }

    if (
      receivedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      throw new BadRequestException("Invalid payment result token");
    }

    try {
      const decoded = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8"),
      );

      if (
        !Number.isInteger(decoded.paymentId) ||
        decoded.paymentId <= 0 ||
        !Number.isFinite(decoded.expiresAt) ||
        decoded.expiresAt <= Date.now()
      ) {
        throw new Error("Invalid or expired token");
      }

      return decoded.paymentId;
    } catch {
      throw new BadRequestException("Invalid or expired payment result token");
    }
  }
  constructor(
  private readonly baleBot: BaleBotService,
  private prisma: PrismaService,
  private encryption: EncryptionService,
  private notificationsService: NotificationsService,
  private emailService: EmailService,
  private smsService: SmsService,
  private notificationTemplatesService: NotificationTemplatesService,
  private readonly inventoryService: InventoryService,
) {}

private async sendPaymentPatternSms(
  phone: string,
  bodyId: string,
  template: string,
  vars: Record<string, string | number>,
) {
  const matches = template.match(/\{([a-zA-Z0-9_]+)\}/g) || [];

  const uniqueVariables = [
    ...new Set(matches.map((match) => match.slice(1, -1))),
  ];

  const tokens = uniqueVariables.map((key) => {
    const value = vars[key];
    return value !== undefined && value !== null ? String(value) : "";
  });

  await this.smsService.sendMelipayamakPattern(phone, bodyId, tokens);
}

  private async notifyPaymentSuccess(paymentId: number): Promise<void> {
    try {
      const payment = await this.prisma.payment.findUnique({
  where: { id: paymentId },
  include: {
    order: {
      include: {
        items: {
          include: {
            product: {
              select: {
                title: true,
              },
            },
          },
        },
      },
    },
  },
});

      if (!payment) return;


const shopSettings = await this.prisma.shopSettings.findUnique({
  where: { id: "singleton" },
  select: { baleOrderNotifications: true },
});

if (shopSettings?.baleOrderNotifications) {
  const adminChatIds = this.baleBot.getAdminChatIds();

  if (adminChatIds.length > 0) {
    const orderItemsText = payment.order.items.length
  ? payment.order.items
      .map((item, index) => {
        const productName = item.product.title;
        const variant = item.variantName
          ? ` (${item.variantName})`
          : "";

        return `${index + 1}. ${productName}${variant} — تعداد: ${item.quantity}`;
      })
      .join("\n")
  : "اقلام سفارش ثبت نشده است";
    const message = [
  "✅ پرداخت سفارش با موفقیت تأیید شد",
  "",
  `شماره سفارش: ${payment.order.orderNumber}`,
  `مبلغ پرداخت: ${Number(payment.amount).toLocaleString("fa-IR")} تومان`,
  "",
  "🛍 اقلام سفارش:",
  orderItemsText,
  "",
  `شناسه پرداخت: ${payment.id}`,
  `کد پیگیری: ${payment.referenceId || "-"}`,
].join("\n");

    await Promise.all(
      adminChatIds.map((chatId) =>
        this.baleBot.sendText(chatId, message).catch((error) => {
          this.logger.warn(
            `Bale payment notification failed for chat ${chatId}`,
            error instanceof Error ? error.message : String(error),
          );
        }),
      ),
    );
  }
}


      const user = await this.prisma.user.findUnique({
        where: { id: payment.order.userId },
      });

      if (!user) return;

      const vars = {
        orderNumber: payment.order.orderNumber,
        amount: payment.amount.toString(),
        userName: user.name || "",
      };

      try {
        await this.notificationsService.create(
          user.id,
          "order_paid",
          "پرداخت سفارش تأیید شد",
          `پرداخت سفارش شماره ${payment.order.orderNumber} با موفقیت تأیید شد.`,
          `/orders/${payment.order.id}`,
          vars,
        );
      } catch (error) {
        console.error("Payment in-app notification failed:", error);
      }

      if (user.email) {
        try {
          const email = await this.notificationTemplatesService.renderEmail(
            "order_paid",
            vars,
          );

          if (email) {
            await this.emailService.send(
              user.email,
              email.subject,
              email.html,
            );
          }
        } catch (error) {
          console.error("Payment email notification failed:", error);
        }
      }

if (user.phone) {
  try {
    const settings =
      await this.notificationTemplatesService.getSmsSettings("order_paid");

    if (settings?.bodyId) {
      await this.sendPaymentPatternSms(
  user.phone,
  settings.bodyId,
  settings.smsTemplate || "",
  vars,
);
    } else if (settings?.smsTemplate) {
      const sms = await this.notificationTemplatesService.renderSms(
        "order_paid",
        vars,
      );

      if (sms) {
        await this.smsService.sendRaw(user.phone, sms);
      }
    }
  } catch (error) {
    console.error("Payment SMS notification failed:", error);
  }
}
    } catch (error) {
      console.error("Payment success notification failed:", error);
    }
  }



async retryOrderPayment(
  orderId: number,
  gateway: string,
  userId: number,
) {
  const normalizedGateway = (gateway || "").toLowerCase();

  if (!["zarinpal", "zibal"].includes(normalizedGateway)) {
    throw new BadRequestException("Only online payment gateways are allowed");
  }

  const availableGateways = await this.getPaymentGateways();

  if (!availableGateways.some((item) => item.id === normalizedGateway)) {
    throw new BadRequestException("Selected payment gateway is disabled");
  }

  type Reservation = {
    inspectZarinpal?: boolean;
    expired?: boolean;
stockUnavailable?: boolean;
    paymentId: number;
    nonce?: string;
    authority?: string;
    gateway: string;
    amount: any;
    paymentUrl?: string;
    reused?: boolean;
    inspectZibal?: boolean;
  };

  // مرحله اول: بررسی سفارش و پرداخت قبلی
  let reservation: Reservation = await this.prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT "id"
      FROM "Order"
      WHERE "id" = ${orderId}
      FOR UPDATE
    `;

    const order = await tx.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    if (order.userId !== userId) {
      throw new ForbiddenException("Access denied");
    }

    if (order.paymentStatus !== "UNPAID") {
      throw new BadRequestException("Order is not unpaid");
    }
    if (!["PENDING", "CONFIRMED"].includes(order.status)) {
      throw new BadRequestException("Order is not eligible for payment");
    }

const existingPayment = await tx.payment.findFirst({
  where: {
    orderId,
    status: "PENDING",
    gateway: { in: ["zarinpal", "zibal"] },
  },
  orderBy: { createdAt: "desc" },
});

if (existingPayment) {
  if (existingPayment.gateway !== normalizedGateway) {
  throw new BadRequestException(
    "Another payment attempt is already pending",
  );
}
  if (!existingPayment.authority) {
    throw new BadRequestException(
      "A payment attempt is still being processed. Please try again later.",
    );
  }

  if (existingPayment.gateway === "zibal") {
    return {
      paymentId: existingPayment.id,
      authority: existingPayment.authority,
      nonce: existingPayment.nonce!,
      gateway: "zibal",
      amount: existingPayment.amount,
      inspectZibal: true,
    };
  }
 return {
    paymentId: existingPayment.id,
    authority: existingPayment.authority,
    nonce: existingPayment.nonce!,
    gateway: "zarinpal",
    amount: existingPayment.amount,
    inspectZarinpal: true,
  };
}

const firstOnlinePayment = await tx.payment.findFirst({
  where: {
    orderId,
    gateway: { in: ["zarinpal", "zibal"] },
  },
  orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  select: { createdAt: true },
});

if (
  firstOnlinePayment &&
  Date.now() >= firstOnlinePayment.createdAt.getTime() + 10 * 60 * 1000
) {
  return { expired: true } as any;
}

const hasStock = await this.inventoryService.hasSufficientOrderStock(
  tx,
  orderId,
);

if (!hasStock) {
  await tx.order.update({
    where: { id: orderId },
    data: { status: "CANCELLED" },
  });

  return { stockUnavailable: true } as any;
}

    const payment = await tx.payment.create({
      data: {
        orderId,
        amount: order.total,
        nonce: randomUUID(),
        gateway: normalizedGateway,
        status: "PENDING",
      },
    });

    return {
      paymentId: payment.id,
      nonce: payment.nonce!,
      gateway: normalizedGateway,
      amount: order.total,
    };
  });

if (reservation.expired) {
  throw new BadRequestException(
    "مهلت پرداخت به پایان رسیده است؛ لطفاً سفارش جدید ثبت کنید.",
  );
}

if (reservation.stockUnavailable) {
  throw new BadRequestException(
    "اقلام سفارش موجود نیست؛ لطفاً سفارش را از ابتدا ثبت کنید",
  );
}

  if (reservation.reused) {
    return reservation;
  }

  // مرحله دوم: استعلام تراکنش قبلی زیبال
  if (reservation.inspectZibal) {
    const zibalResult = await this.verifyZibalTransaction(
      reservation.authority!,
    );

    // اگر پرداخت قبلی موفق شده باشد، همان را در سیستم ثبت می‌کنیم.
    if (zibalResult.verified) {
      const verified = await this.verifyZibalPayment(
        reservation.authority!,
        reservation.nonce!,
      );

      if (!verified.success) {
        throw new ServiceUnavailableException(
          "Previous Zibal payment could not be confirmed locally",
        );
      }

      throw new BadRequestException(
        "This order has already been paid. Please refresh the order page.",
      );
    }

    // فقط انصراف یا خطاهای قطعی را شکست‌خورده محسوب می‌کنیم.
    if (zibalResult.code !== 202) {
      throw new BadRequestException(
        "Previous payment is still pending or its status is uncertain. Please try again later.",
      );
    }

    // مبلغ تراکنش قبلی باید با مبلغ ثبت‌شده مطابقت داشته باشد.
    if (
      zibalResult.amount !== null &&
      zibalResult.amount !== reservation.amount.toNumber()
    ) {
      throw new BadRequestException(
        "Previous payment amount does not match the order",
      );
    }





    // مرحله سوم: بستن تلاش قبلی و رزرو تلاش جدید به شکل اتمیک
    reservation = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id"
        FROM "Order"
        WHERE "id" = ${orderId}
        FOR UPDATE
      `;

      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order || order.paymentStatus !== "UNPAID") {
        throw new BadRequestException(
          "Order is no longer eligible for payment",
        );
      }

      if (!["PENDING", "CONFIRMED"].includes(order.status)) {
        throw new BadRequestException(
          "Order is no longer eligible for payment",
        );
      }

      const firstOnlinePayment = await tx.payment.findFirst({
  where: {
    orderId,
    gateway: { in: ["zarinpal", "zibal"] },
  },
  orderBy: { createdAt: "asc" },
  select: { createdAt: true },
});

if (!firstOnlinePayment) {
  throw new BadRequestException("No previous online payment attempt found");
}

const retryExpiresAt = new Date(
  firstOnlinePayment.createdAt.getTime() + 10 * 60 * 1000,
);

if (new Date() >= retryExpiresAt) {
  await tx.payment.updateMany({
    where: {
      id: reservation.paymentId,
      status: "PENDING",
      gateway: "zibal",
      authority: reservation.authority,
    },
    data: {
      status: "FAILED",
    },
  });

  return { stockUnavailable: false, expired: true } as any;
}

      const hasStock = await this.inventoryService.hasSufficientOrderStock(
  tx,
  orderId,
);

if (!hasStock) {
  await tx.order.update({
    where: { id: orderId },
    data: { status: "CANCELLED" },
  });

  return { stockUnavailable: true } as any;
}

      const failedAttempt = await tx.payment.updateMany({
        where: {
          id: reservation.paymentId,
          status: "PENDING",
          gateway: "zibal",
          authority: reservation.authority,
        },
        data: {
          status: "FAILED",
        },
      });

      if (failedAttempt.count !== 1) {
        throw new BadRequestException(
          "Payment attempt has already been processed. Please refresh the page.",
        );
      }

      const payment = await tx.payment.create({
        data: {
          orderId,
          amount: order.total,
          nonce: randomUUID(),
          gateway: normalizedGateway,
          status: "PENDING",
        },
      });

      return {
        paymentId: payment.id,
        nonce: payment.nonce!,
        gateway: normalizedGateway,
        amount: payment.amount,
      };
    });
  }

  if ((reservation as any).stockUnavailable) {
  throw new BadRequestException(
    "اقلام سفارش موجود نیست؛ لطفاً سفارش را از ابتدا ثبت کنید",
  );
}
if ((reservation as any).expired) {
  throw new BadRequestException(
    "مهلت پرداخت به پایان رسیده است؛ لطفاً سفارش جدید ثبت کنید.",
  );
}

// استعلام وضعیت پرداخت قبلی زرین‌پال
if (reservation.inspectZarinpal) {
  const zarinpalResult = await this.verifyZarinpalPayment(
    reservation.authority!,
    reservation.amount.toNumber(),
  );

  if (zarinpalResult.verified) {
    const verified = await this.verifyPayment(
      reservation.authority!,
      reservation.nonce!,
      "OK",
    );

    if (!verified.success) {
      throw new ServiceUnavailableException(
        "Previous Zarinpal payment could not be confirmed locally",
      );
    }

    throw new BadRequestException(
      "This order has already been paid. Please refresh the order page.",
    );
  }

  throw new BadRequestException(
    "Previous Zarinpal payment is still pending or its status is uncertain. Please try again later.",
  );
}
  // مرحله چهارم: ایجاد پرداخت در درگاه
  let result: { authority: string; url: string };

  try {
    if (normalizedGateway === "zarinpal") {
      result = await this.requestZarinpalPayment(
        reservation.amount.toNumber(),
        orderId,
        reservation.nonce!,
      );
    } else {
      result = await this.requestZibalPayment(
        reservation.amount.toNumber(),
        orderId,
        reservation.nonce!,
      );
    }
  } catch (error) {
    if (error instanceof GatewayRequestRejectedError) {
      await this.prisma.payment.updateMany({
        where: {
          id: reservation.paymentId,
          status: "PENDING",
          authority: null,
        },
        data: {
          status: "FAILED",
        },
      });
    }

    throw error;
  }

 const finalized = await this.prisma.$transaction(async (tx) => {
  await tx.$queryRaw`
    SELECT "id"
    FROM "Order"
    WHERE "id" = ${orderId}
    FOR UPDATE
  `;

  const order = await tx.order.findUnique({
    where: { id: orderId },
  });

  const currentPayment = await tx.payment.findUnique({
    where: { id: reservation.paymentId },
  });

  if (
    !order ||
    order.paymentStatus !== "UNPAID" ||
    !["PENDING", "CONFIRMED"].includes(order.status) ||
    !currentPayment ||
    currentPayment.status !== "PENDING" ||
    currentPayment.authority !== null
  ) {
    if (currentPayment?.status === "PENDING") {
      await tx.payment.updateMany({
        where: {
          id: reservation.paymentId,
          status: "PENDING",
          authority: null,
        },
        data: { status: "FAILED" },
      });
    }

    return { kind: "invalid" as const };
  }

  const firstOnlinePayment = await tx.payment.findFirst({
    where: {
      orderId,
      gateway: { in: ["zarinpal", "zibal"] },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { createdAt: true },
  });

  const retryExpiresAt = firstOnlinePayment
    ? firstOnlinePayment.createdAt.getTime() + 10 * 60 * 1000
    : 0;

  const hasStock =
    await this.inventoryService.hasSufficientOrderStock(tx, orderId);

  if (!hasStock) {
    await tx.order.update({
      where: { id: orderId },
      data: { status: "CANCELLED" },
    });

    await tx.payment.updateMany({
      where: {
        orderId,
        status: "PENDING",
        gateway: { in: ["zarinpal", "zibal"] },
      },
      data: { status: "FAILED" },
    });

    return { kind: "stock-unavailable" as const };
  }

  const updated = await tx.payment.updateMany({
    where: {
      id: reservation.paymentId,
      status: "PENDING",
      authority: null,
    },
    data: { authority: result.authority },
  });

  if (updated.count !== 1) {
    return { kind: "invalid" as const };
  }

  const payment = await tx.payment.findUnique({
    where: { id: reservation.paymentId },
  });

  return payment
    ? { kind: "success" as const, payment }
    : { kind: "invalid" as const };
});



if (finalized.kind === "stock-unavailable") {
  throw new BadRequestException(
    "اقلام سفارش موجود نیست؛ لطفاً سفارش را از ابتدا ثبت کنید",
  );
}

if (finalized.kind !== "success") {
  throw new BadRequestException(
    "سفارش دیگر شرایط پرداخت ندارد؛ لطفاً صفحه را تازه‌سازی کنید.",
  );
}

return {
  paymentId: finalized.payment.id,
  authority: finalized.payment.authority,
  gateway: normalizedGateway,
  amount: finalized.payment.amount,
  paymentUrl: result.url,
};
}



async requestPayment(orderId: number, gateway = "zarinpal", userId?: number) {
  const normalizedGateway = (gateway || "").toLowerCase();

  const availableGateways = await this.getPaymentGateways();
  if (!availableGateways.some((item) => item.id === normalizedGateway)) {
    throw new BadRequestException("Unsupported or disabled payment gateway");
  }

  const nonce = randomUUID();

  // پرداخت در محل
  if (normalizedGateway === "cod") {
    const payment = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "Order"
        WHERE "id" = ${orderId}
        FOR UPDATE
      `;

      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order) throw new NotFoundException("Order not found");

      if (userId !== undefined && order.userId !== userId) {
        throw new ForbiddenException("Access denied");
      }

      if (
        order.paymentStatus !== "UNPAID" ||
        !["PENDING", "CONFIRMED"].includes(order.status)
      ) {
        throw new BadRequestException(
          "Order is not eligible for cash on delivery",
        );
      }

      const existingPayment = await tx.payment.findFirst({
        where: {
          orderId,
          status: "PENDING",
        },
        orderBy: { createdAt: "desc" },
      });

      if (existingPayment) {
        if (existingPayment.gateway === "cod") {
          return existingPayment;
        }

        throw new BadRequestException(
          "Another payment attempt is already pending",
        );
      }

      await this.inventoryService.deductOrderStock(
        tx,
        orderId,
        order.userId,
      );

      const createdPayment = await tx.payment.create({
        data: {
          orderId,
          amount: order.total,
          authority: `COD-${nonce}`,
          nonce,
          gateway: "cod",
          status: "PENDING",
        },
      });

      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentMethod: "cod",
          paymentStatus: "UNPAID",
          status: "PENDING",
        },
      });

      return createdPayment;
    });

    return {
      paymentId: payment.id,
      gateway: "cod",
      paymentUrl: null,
      authority: payment.authority,
      message: "سفارش ثبت شد و پرداخت هنگام تحویل انجام می‌شود.",
    };
  }

  if (!["zarinpal", "zibal"].includes(normalizedGateway)) {
    throw new BadRequestException("Unsupported payment gateway");
  }

 type Reservation = {
  expired?: boolean;
  stockUnavailable?: boolean;
  paymentId: number;
  nonce?: string;
  authority?: string | null;
  gateway: string;
  amount: any;
  reused?: boolean;
  paymentUrl?: string;
  inspectZibal?: boolean;
  inspectZarinpal?: boolean;
};

  // رزرو پرداخت قبل از تماس با درگاه
  const reservation: Reservation = await this.prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "Order"
        WHERE "id" = ${orderId}
        FOR UPDATE
      `;

      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order) throw new NotFoundException("Order not found");

      if (userId !== undefined && order.userId !== userId) {
        throw new ForbiddenException("Access denied");
      }

      if (order.paymentStatus !== "UNPAID") {
        throw new BadRequestException("Order is not unpaid");
      }

      if (!["PENDING", "CONFIRMED"].includes(order.status)) {
        throw new BadRequestException("Order is not eligible for payment");
      }

      const existingPayment = await tx.payment.findFirst({
        where: {
          orderId,
          status: "PENDING",
        },
        orderBy: { createdAt: "desc" },
      });

      if (existingPayment) {
  if (!existingPayment.authority) {
    throw new BadRequestException(
      "A payment attempt is still being processed. Please try again later.",
    );
  }
if (existingPayment.gateway !== normalizedGateway) {
  throw new BadRequestException(
    "Another payment attempt is already pending",
  );
}
  return {
    paymentId: existingPayment.id,
    nonce: existingPayment.nonce!,
    authority: existingPayment.authority,
    amount: existingPayment.amount,
    gateway: existingPayment.gateway,
inspectZibal: existingPayment.gateway === "zibal",
inspectZarinpal: existingPayment.gateway === "zarinpal",
  };
}

      const firstOnlinePayment = await tx.payment.findFirst({
        where: {
          orderId,
          gateway: { in: ["zarinpal", "zibal"] },
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { createdAt: true },
      });

      if (
        firstOnlinePayment &&
        Date.now() >= firstOnlinePayment.createdAt.getTime() + 10 * 60 * 1000
      ) {
        throw new BadRequestException(
          "Payment deadline has expired. Please place a new order.",
        );
      }

      const payment = await tx.payment.create({
        data: {
          orderId,
          amount: order.total,
          nonce,
          gateway: normalizedGateway,
          status: "PENDING",
        },
      });

      return {
        paymentId: payment.id,
        nonce: payment.nonce!,
        gateway: normalizedGateway,
        amount: payment.amount,
      };
    },
  );

   if (reservation.inspectZibal) {
    const result = await this.verifyZibalTransaction(
      reservation.authority!,
    );

    if (result.verified) {
      const verified = await this.verifyZibalPayment(
        reservation.authority!,
        reservation.nonce!,
      );

      if (verified.success) {
        throw new BadRequestException(
          "This order has already been paid. Please refresh the order page.",
        );
      }
    }

    throw new BadRequestException(
      "Previous Zibal payment is still pending or its status is uncertain. Please try again later.",
    );
  }

  if (reservation.inspectZarinpal) {
    const result = await this.verifyZarinpalPayment(
      reservation.authority!,
      reservation.amount.toNumber(),
    );

    if (result.verified) {
      const verified = await this.verifyPayment(
        reservation.authority!,
        reservation.nonce!,
        "OK",
      );

      if (verified.success) {
        throw new BadRequestException(
          "This order has already been paid. Please refresh the order page.",
        );
      }
    }

    throw new BadRequestException(
      "Previous Zarinpal payment is still pending or its status is uncertain. Please try again later.",
    );
  }

  // درخواست به درگاه خارج از تراکنش دیتابیس
  let result: { authority: string; url: string };

  try {
    if (normalizedGateway === "zarinpal") {
      result = await this.requestZarinpalPayment(
        reservation.amount.toNumber(),
        orderId,
        reservation.nonce!,
      );
    } else {
      result = await this.requestZibalPayment(
        reservation.amount.toNumber(),
        orderId,
        reservation.nonce!,
      );
    }
  } catch (error) {
    if (error instanceof GatewayRequestRejectedError) {
      await this.prisma.payment.updateMany({
        where: {
          id: reservation.paymentId,
          status: "PENDING",
          authority: null,
        },
        data: {
          status: "FAILED",
        },
      });
    }

    throw error;
  }

  // ثبت authority فقط در صورت معتبر بودن مجدد سفارش
  const finalizedPayment = await this.prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT "id" FROM "Order"
      WHERE "id" = ${orderId}
      FOR UPDATE
    `;

    const order = await tx.order.findUnique({
      where: { id: orderId },
    });

    const currentPayment = await tx.payment.findUnique({
      where: { id: reservation.paymentId },
    });

    if (
      !order ||
      order.paymentStatus !== "UNPAID" ||
      !["PENDING", "CONFIRMED"].includes(order.status) ||
      !currentPayment ||
      currentPayment.status !== "PENDING" ||
      currentPayment.authority !== null
    ) {
      if (currentPayment?.status === "PENDING") {
        await tx.payment.updateMany({
          where: {
            id: reservation.paymentId,
            status: "PENDING",
            authority: null,
          },
          data: { status: "FAILED" },
        });
      }

      return null;
    }

    const updated = await tx.payment.updateMany({
      where: {
        id: reservation.paymentId,
        status: "PENDING",
        authority: null,
      },
      data: {
        authority: result.authority,
      },
    });

    if (updated.count !== 1) {
      return null;
    }

    return tx.payment.findUnique({
      where: { id: reservation.paymentId },
    });
  });

  if (!finalizedPayment) {
    throw new BadRequestException(
      "Order is no longer eligible for payment. Please refresh the page.",
    );
  }

  return {
    paymentId: finalizedPayment.id,
    authority: finalizedPayment.authority,
    gateway: normalizedGateway,
    amount: finalizedPayment.amount,
    paymentUrl: result.url,
  };
}



private async verifyZibalTransaction(trackId: string) {
  const merchantId = await this.getZibalMerchantId();

  if (!merchantId) {
    throw new ServiceUnavailableException(
      "Zibal merchant is not configured",
    );
  }

  const response = await fetch("https://gateway.zibal.ir/v1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      merchant: merchantId,
      trackId: Number(trackId),
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ServiceUnavailableException(
      "Zibal verification service is unavailable",
    );
  }

  return {
    verified: data.result === 100 || data.result === 201,
    refId: data.refNumber ? String(data.refNumber) : trackId,
    code: data.result,
    status:
      typeof data.status === "number"
        ? data.status
        : Number.isFinite(Number(data.status))
          ? Number(data.status)
          : null,
    amount:
      Number.isFinite(Number(data.amount))
        ? Number(data.amount)
        : null,
    message: data.message,
  };
}


  async verifyZibalPayment(trackId: string, nonce?: string) {
    if (!nonce || !/^\d+$/.test(trackId)) {
      throw new ForbiddenException("Invalid payment parameters");
    }

    const payment = await this.prisma.payment.findFirst({
      where: {
        authority: trackId,
        nonce,
        gateway: "zibal",
      },
      include: { order: true },
    });

    if (!payment) {
      throw new NotFoundException("Zibal payment not found");
    }

    if (payment.status === "PAID") {
      return {
        success: true,
        paymentId: payment.id,
        referenceId: payment.referenceId,
        orderNumber: payment.order.orderNumber,
        alreadyVerified: true,
      };
    }



    if (payment.amount.comparedTo(payment.order.total) !== 0) {
      throw new BadRequestException("Payment amount mismatch");
    }

    const result = await this.verifyZibalTransaction(trackId);

if (!result.verified) {
  const isDefinitiveFailure = result.code === 202;

  return {
    success: false,
    pending: !isDefinitiveFailure,
    failed: isDefinitiveFailure,
    paymentId: payment.id,
    message: isDefinitiveFailure
      ? "Zibal payment was not successful"
      : "Zibal verification is not confirmed",
    code: result.code,
  };
}

if (
  result.amount === null ||
  result.amount !== payment.amount.toNumber()
) {
  throw new BadRequestException("Zibal payment amount mismatch");
}

    const now = new Date();


try {
  await this.prisma.$transaction(async (tx) => {
    // قفل سفارش برای جلوگیری از تداخل با لغو یا تغییر روش پرداخت
    await tx.$queryRaw`
      SELECT "id" FROM "Order" WHERE "id" = ${payment.orderId} FOR UPDATE
    `;

    const currentOrder = await tx.order.findUnique({
      where: { id: payment.orderId },
    });

    if (!currentOrder) {
      throw new NotFoundException("سفارش پیدا نشد");
    }

    if (currentOrder.paymentMethod?.toLowerCase() === "cod") {
      throw new BadRequestException(
        "این سفارش به پرداخت در محل تغییر کرده است",
      );
    }

    if (currentOrder.status === "CANCELLED") {
      throw new BadRequestException("این سفارش لغو شده است");
    }


    const paymentUpdate = await tx.payment.updateMany({
      where: {
        id: payment.id,
        status: { in: ["PENDING", "FAILED"] },
      },
      data: {
        status: "PAID",
        referenceId: result.refId,
        paidAt: now,
        verifiedAt: now,
      },
    });

    if (paymentUpdate.count !== 1) {
      throw new BadRequestException("Payment has already been processed");
    }

    // کسر موجودی فقط پس از تأیید موفق درگاه
    await this.inventoryService.deductOrderStock(
      tx,
      payment.orderId,
      payment.order.userId,
    );

    const zibalSetting = await this.prisma.siteConfig.findUnique({
  where: { key: "zarinpal_code_hesab_jari" },
});

const zibalCodeHesabJari = zibalSetting?.value?.trim() || null;


   const orderUpdate = await tx.order.updateMany({
  where: {
    id: payment.orderId,
    paymentStatus: "UNPAID",
    status: { in: ["PENDING", "CONFIRMED"] },
  },
      data: {
        paymentStatus: "PAID",
        status: "PAID",
        paidAt: now,
        codeHesabJari: zibalCodeHesabJari,
        paymentType: "ONLINE",
      },
    });

    if (orderUpdate.count !== 1) {
      throw new BadRequestException(
        "Order has already been paid or processed",
      );
    }
  });
await this.notifyPaymentSuccess(payment.id);
      return {
        success: true,
        paymentId: payment.id,
        referenceId: result.refId,
        orderNumber: payment.order.orderNumber,
      };
    } catch (error) {
      const latestPayment = await this.prisma.payment.findUnique({
        where: { id: payment.id },
        include: { order: true },
      });

      if (latestPayment?.status === "PAID") {
        return {
          success: true,
          paymentId: latestPayment.id,
          referenceId: latestPayment.referenceId,
          orderNumber: latestPayment.order.orderNumber,
          alreadyVerified: true,
        };
      }

      throw error;
    }
  }

  async verifyPayment(authority: string, nonce?: string, status?: string) {
    if (!nonce) {
      throw new ForbiddenException("Missing nonce");
    }

    const payment = await this.prisma.payment.findFirst({
      where: { authority, nonce },
      include: { order: true },
    });

    if (!payment) {
      throw new NotFoundException("Payment not found");
    }

    if (payment.status === "PAID") {

      return {
        success: true,
        paymentId: payment.id,
        referenceId: payment.referenceId,
        orderNumber: payment.order.orderNumber,
        alreadyVerified: true,
      };
    }

    if (payment.gateway === "cod") {
      throw new BadRequestException(
        "پرداخت در محل پس از تحویل سفارش تأیید می‌شود.",
      );
    }

    if (payment.gateway !== "zarinpal") {
      throw new BadRequestException("Unsupported payment gateway");
    }

    // مبلغ پرداخت باید دقیقاً با مبلغ سفارش برابر باشد.
    if (payment.amount.comparedTo(payment.order.total) !== 0) {
      this.logger.error(`Payment amount mismatch. Payment ID: ${payment.id}`);

      throw new BadRequestException("Payment amount mismatch");
    }

    const result = await this.verifyZarinpalPayment(
      authority,
      payment.amount.toNumber(),
    );

    if (!result.verified) {
  const isDefinitiveFailure = result.code === -51;

  this.logger.warn(
    `Zarinpal verification not confirmed. Code: ${result.code}, Payment ID: ${payment.id}`,
  );

  return {
    success: false,
    pending: !isDefinitiveFailure,
    failed: isDefinitiveFailure,
    paymentId: payment.id,
    message: isDefinitiveFailure
      ? "Zarinpal payment failed"
      : "Payment verification is not confirmed yet",
    code: result.code,
  };
}

    const now = new Date();

    try {
      await this.prisma.$transaction(async (tx) => {
  // قفل سفارش برای جلوگیری از تداخل با لغو یا تغییر روش پرداخت
  await tx.$queryRaw`
    SELECT "id" FROM "Order" WHERE "id" = ${payment.orderId} FOR UPDATE
  `;

  const currentOrder = await tx.order.findUnique({
    where: { id: payment.orderId },
  });

  if (!currentOrder) {
    throw new NotFoundException("سفارش پیدا نشد");
  }

  if (currentOrder.paymentMethod?.toLowerCase() === "cod") {
    throw new BadRequestException(
      "این سفارش به پرداخت در محل تغییر کرده است",
    );
  }

  if (currentOrder.status === "CANCELLED") {
    throw new BadRequestException("این سفارش لغو شده است");
  }

  const paymentUpdate = await tx.payment.updateMany({
    where: {
      id: payment.id,
      status: { in: ["PENDING", "FAILED"] },
    },
    data: {
      status: "PAID",
      referenceId: result.refId,
      paidAt: now,
      verifiedAt: now,
    },
  });

  if (paymentUpdate.count !== 1) {
    throw new BadRequestException("Payment has already been processed");
  }

  // کسر موجودی فقط پس از تأیید موفق زرین‌پال
  await this.inventoryService.deductOrderStock(
    tx,
    payment.orderId,
    payment.order.userId,
  );

  const orderUpdate = await tx.order.updateMany({
  where: {
    id: payment.orderId,
    paymentStatus: "UNPAID",
    status: { in: ["PENDING", "CONFIRMED"] },
  },
    data: {
      paymentStatus: "PAID",
      status: "PAID",
      paidAt: now,
    },
  });

  if (orderUpdate.count !== 1) {
    throw new BadRequestException(
      "Order has already been paid or processed",
    );
  }
});

      await this.notifyPaymentSuccess(payment.id);
      return {
        success: true,
        paymentId: payment.id,
        referenceId: result.refId,
        orderNumber: payment.order.orderNumber,
      };
    } catch (error) {
      // اگر درخواست هم‌زمان دیگری پرداخت را تأیید کرده باشد،
      // نتیجه موفق قبلی را برمی‌گردانیم.
      const latestPayment = await this.prisma.payment.findUnique({
        where: { id: payment.id },
        include: { order: true },
      });

      if (latestPayment?.status === "PAID") {
        return {
          success: true,
          paymentId: payment.id,
          referenceId: latestPayment.referenceId,
          orderNumber: latestPayment.order.orderNumber,
          alreadyVerified: true,
        };
      }

      throw error;
    }
  }


async getPaymentGateways() {
  const [merchantId, zibalMerchantId, codSetting] = await Promise.all([
    this.getZarinpalMerchantId(),
    this.getZibalMerchantId(),
    this.prisma.siteConfig.findUnique({
      where: { key: "cash_on_delivery" },
      select: { value: true },
    }),
  ]);

  const gateways: { id: string; name: string; icon: string }[] = [];

  if (merchantId) {
    gateways.push({
      id: "zarinpal",
      name: "زرین‌پال",
      icon: "zarinpal.png",
    });
  }

  if (zibalMerchantId) {
    gateways.push({
      id: "zibal",
      name: "زیبال",
      icon: "zibal.png",
    });
  }

  if (codSetting?.value === "true") {
    gateways.push({
      id: "cod",
      name: "پرداخت در محل",
      icon: "cod.png",
    });
  }

  return gateways;
}

  private getPaymentUrl(gateway: string, authority: string): string {
    switch (gateway) {
      case "zarinpal":
        return `https://www.zarinpal.com/pg/StartPay/${authority}`;
      case "zibal":
        return `https://gateway.zibal.ir/start/${authority}`;
      default:
        return "#";
    }
  }

   private async requestZarinpalPayment(
    amount: number,
    orderId: number,
    nonce: string,
  ) {
    const merchantId = await this.getZarinpalMerchantId();

    if (!merchantId) {
      throw new ServiceUnavailableException(
        "Zarinpal merchant is not configured",
      );
    }

    const callbackBase =
      process.env.ZARINPAL_CALLBACK_URL ||
      "http://localhost:8000/api/v1/payments/verify";

    const callback = new URL(callbackBase);
    callback.searchParams.set("nonce", nonce);

    const response = await fetch(`${ZARINPAL_API}/payment/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        merchant_id: merchantId,
        currency: "IRR",
        amount,
        description: `سفارش شماره ${orderId}`,
        callback_url: callback.toString(),
      }),
    });

    let data: any;

    try {
      data = await response.json();
    } catch (err) {
      this.logger.warn("Zarinpal request payment JSON parse failed");
      throw new ServiceUnavailableException(
        "Zarinpal returned an unreadable response",
      );
    }

    if (
  response.ok &&
  data.data?.code === 100 &&
  typeof data.data.authority === "string" &&
  data.data.authority.length > 0
) {
  return {
    authority: data.data.authority,
    url: `https://www.zarinpal.com/pg/StartPay/${data.data.authority}`,
  };
}

    if (
  response.ok &&
  data.errors &&
  typeof data.errors.code === "number"
) {
  this.logger.warn(
    `Zarinpal returned an error response: ${data.errors.code} - ${data.errors.message || "Unknown error"}`,
  );
}

throw new ServiceUnavailableException(
  "Zarinpal payment request could not be confirmed",
);

    throw new ServiceUnavailableException(
      "Zarinpal payment request could not be confirmed",
    );
  }

    private async requestZibalPayment(
    amount: number,
    orderId: number,
    nonce: string,
  ) {
    const merchantId = await this.getZibalMerchantId();

    if (!merchantId) {
      throw new ServiceUnavailableException(
        "Zibal merchant is not configured",
      );
    }

    const callbackBase =
      process.env.ZIBAL_CALLBACK_URL ||
      "http://localhost:8000/api/v1/payments/zibal/verify";

    const callback = new URL(callbackBase);
    callback.searchParams.set("nonce", nonce);

    const response = await fetch("https://gateway.zibal.ir/v1/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        merchant: merchantId,
        amount,
        callbackUrl: callback.toString(),
        description: `سفارش شماره ${orderId}`,
        orderId: String(orderId),
      }),
    });

    let data: any;

    try {
      data = await response.json();
    } catch (err) {
      this.logger.warn("Zibal request payment JSON parse failed");
      throw new ServiceUnavailableException(
        "Zibal returned an unreadable response",
      );
    }

    if (response.ok && data.result === 100 && data.trackId) {
      return {
        authority: String(data.trackId),
        url: `https://gateway.zibal.ir/start/${data.trackId}`,
      };
    }

        // Only known definitive rejection codes mark the attempt as failed.
    const definitiveRejectionCodes = [102, 103, 104, 105, 106, 113];

    if (
      response.ok &&
      Number.isInteger(data.result) &&
      definitiveRejectionCodes.includes(data.result)
    ) {
      this.logger.error(
        `Zibal rejected payment request: ${data.message || data.result}`,
      );

      throw new GatewayRequestRejectedError(
        data.message || "Zibal rejected the payment request",
      );
    }

    throw new ServiceUnavailableException(
      "Zibal payment request could not be confirmed",
    );
  }

async recheckPayment(paymentId: number) {
  const payment = await this.prisma.payment.findUnique({
    where: { id: paymentId },
    select: {
      id: true,
      status: true,
      gateway: true,
      authority: true,
      nonce: true,
    },
  });

  if (!payment) {
    throw new NotFoundException("Payment not found");
  }

  if (payment.status === "PAID") {
    return { success: true, paymentId };
  }

  // پرداختی که درخواست آن از درگاه رد شده و authority ندارد
  if (!payment.authority || !payment.nonce) {
    return {
      success: false,
      pending: false,
      failed: payment.status === "FAILED",
      paymentId,
    };
  }

  let result: any;

  if (payment.gateway === "zibal") {
    result = await this.verifyZibalPayment(
      payment.authority,
      payment.nonce,
    );
  } else if (payment.gateway === "zarinpal") {
    result = await this.verifyPayment(
      payment.authority,
      payment.nonce,
    );
  } else {
    return {
      success: false,
      pending: true,
      failed: false,
      paymentId,
    };
  }

  // فقط شکست قطعی را در دیتابیس ثبت می‌کنیم.
  if (result.failed === true) {
    await this.prisma.payment.updateMany({
      where: {
        id: paymentId,
        status: { in: ["PENDING", "FAILED"] },
      },
      data: { status: "FAILED" },
    });
  }

  return result;
}

 async getPaymentResult(token: string) {
  const paymentId = this.verifyPaymentResultToken(token);

  let payment = await this.prisma.payment.findUnique({
    where: { id: paymentId },
    select: {
      id: true,
      status: true,
      amount: true,
      referenceId: true,
      gateway: true,
      authority: true,
      nonce: true,
      order: {
        select: {
          orderNumber: true,
          paymentStatus: true,
        },
      },
    },
  });

  if (!payment) {
    throw new NotFoundException("Payment not found");
  }

  // اگر پرداخت هنوز معلق است، همان تراکنش را دوباره استعلام کن.
  if (
    payment.status === "PENDING" &&
    payment.authority &&
    payment.nonce
  ) {
    try {
      if (payment.gateway === "zibal") {
        await this.verifyZibalPayment(
          payment.authority,
          payment.nonce,
        );
      } else if (payment.gateway === "zarinpal") {
        await this.verifyPayment(
          payment.authority,
          payment.nonce,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Payment recheck failed. Payment ID: ${payment.id}`,
      );
    }

    // وضعیت نهایی را دوباره از دیتابیس بخوان.
    payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      select: {
        id: true,
        status: true,
        amount: true,
        referenceId: true,
        gateway: true,
        authority: true,
        nonce: true,
        order: {
          select: {
            orderNumber: true,
            paymentStatus: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException("Payment not found");
    }
  }

  return {
    success: payment.status === "PAID",
    status: payment.status,
    orderNumber: payment.order.orderNumber,
    amount: payment.amount.toString(),
    referenceId: payment.referenceId,
    gateway: payment.gateway,
  };
}

  private async verifyZarinpalPayment(authority: string, amount: number) {
    const merchantId = await this.getZarinpalMerchantId();

    if (!merchantId) {
      throw new ServiceUnavailableException(
        "Zarinpal merchant is not configured",
      );
    }

    const response = await fetch(`${ZARINPAL_API}/payment/verify.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        merchant_id: merchantId,
        authority,
        amount,
        currency: "IRR",
      }),
    });

    if (!response.ok) {
      this.logger.error(`Zarinpal verify HTTP error: ${response.status}`);
      throw new ServiceUnavailableException(
        "Zarinpal verification service is unavailable",
      );
    }

    const data = await response.json().catch(() => null);

    if (!data) {
      throw new ServiceUnavailableException("Invalid response from Zarinpal");
    }

    const code = Number(data.data?.code);
    const refId = data.data?.ref_id;

    if ((code === 100 || code === 101) && refId != null) {
      return {
        verified: true,
        refId: String(refId),
        code,
      };
    }

    if (code === 100 || code === 101) {
      this.logger.error(
        `Zarinpal returned success code ${code} without ref_id. Authority: ${authority}`,
      );

      throw new ServiceUnavailableException(
        "Zarinpal verification returned no reference ID",
      );
    }

    this.logger.warn(`Zarinpal verification failed. Code: ${code}`);

    return {
      verified: false,
      refId: null,
      code,
    };
  }

  private async getZarinpalMerchantId() {
    const settings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
      select: { zarinpalMerchant: true },
    });
    const fromSettings = this.encryption.decrypt(
      settings?.zarinpalMerchant || "",
    );
    const merchantId = fromSettings || process.env.ZARINPAL_MERCHANT_ID || "";
    if (!merchantId || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(merchantId)) {
      return "";
    }
    return merchantId;
  }

  private async getZibalMerchantId() {
    const settings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
      select: { zibalMerchant: true },
    });

    const fromSettings = this.encryption.decrypt(settings?.zibalMerchant || "");

    const merchantId = fromSettings || process.env.ZIBAL_MERCHANT_ID || "";

    if (!merchantId) {
      return "";
    }

    return merchantId;
  }
}
