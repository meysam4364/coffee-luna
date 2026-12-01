
import { INestApplicationContext } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/common/prisma.service";
import { OrdersService } from "../src/modules/orders/orders.service";
import { PaymentsService } from "../src/modules/payments/payments.service";

jest.setTimeout(120_000);

describe("Payment expiry integration", () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let orders: OrdersService;
  let payments: PaymentsService;

  let testUserId: number;
  let testAddressId: number;
  let productId: number;

  const TEST_PREFIX = `PAYMENT-TEST-${Date.now()}`;

  // جلوگیری از ارسال اعلان و پیام واقعی در تست
  const noExternalCalls = new Proxy(
    {},
    {
      get: () => async () => undefined,
    },
  );

  beforeAll(async () => {
    if (process.env.PAYMENT_TEST_ALLOW_CURRENT_DB !== "true") {
      throw new Error(
        "برای اجرای تست، PAYMENT_TEST_ALLOW_CURRENT_DB=true را تنظیم کنید.",
      );
    }

    app = await NestFactory.createApplicationContext(AppModule, {
      logger: ["error", "warn"],
    });

    prisma = app.get(PrismaService);
    orders = app.get(OrdersService);
    payments = app.get(PaymentsService);
    // دور زدن ناسازگاری ستون‌های ShopSettings در دیتابیس فعلی
const ordersPrisma = (orders as any).prisma;

Object.defineProperty(ordersPrisma, "shopSettings", {
  configurable: true,
  value: {
    findUnique: jest.fn().mockResolvedValue(null),
  },
});

    // فقط درگاه آزمایشی؛ هیچ درخواست HTTP واقعی به درگاه ارسال نمی‌شود.
    (payments as any).getPaymentGateways = async () => [
      { id: "zarinpal" },
    ];

    (payments as any).requestZarinpalPayment = async (
      _amount: number,
      orderId: number,
      nonce: string,
    ) => ({
      authority: `TEST-${orderId}-${nonce}`,
      url: "https://sandbox.invalid/payment",
    });

    // جلوگیری از ارسال پیام‌های واقعی
    for (const serviceName of [
      "notificationsService",
      "emailService",
      "smsService",
      "notificationTemplatesService",
      "baleBot",
      "customerClubService",
    ]) {
      if ((orders as any)[serviceName]) {
        (orders as any)[serviceName] = noExternalCalls;
      }

      if ((payments as any)[serviceName]) {
        (payments as any)[serviceName] = noExternalCalls;
      }
    }

    // انتخاب آدرس موجود فقط برای کپی اطلاعات معتبر آن
    const sourceAddress = await prisma.address.findFirst();

    if (!sourceAddress) {
      throw new Error("هیچ آدرسی در دیتابیس وجود ندارد.");
    }

    const shippingRate =
      await prisma.provinceShippingRate.findUnique({
        where: { province: sourceAddress.province },
      });

    if (!shippingRate) {
      throw new Error(
        `برای استان ${sourceAddress.province} تعرفه ارسال ثبت نشده است.`,
      );
    }



    // ایجاد کاربر آزمایشی مستقل
    const user = await prisma.user.create({
      data: {
        name: `${TEST_PREFIX} User`,
        password: "Payment-Test-Password-123",
        family: "Integration",
        role: "CUSTOMER",
      },
    });

    testUserId = user.id;

    const address = await prisma.address.create({
      data: {
        userId: testUserId,
        title: "Payment Test",
        receiverName: "Payment Test",
        phone: sourceAddress.phone,
        province: sourceAddress.province,
        city: sourceAddress.city,
        postalCode: sourceAddress.postalCode,
        addressText: sourceAddress.addressText,
        isDefault: true,
      },
    });

    testAddressId = address.id;

    const product = await prisma.product.findFirst({
      where: {
        isActive: true,
        stock: { gt: 0 },
      },
      orderBy: { id: "asc" },
    });

    if (!product) {
      throw new Error("محصول فعال با موجودی کافی پیدا نشد.");
    }

    productId = product.id;

    console.log("Test user:", testUserId);
    console.log("Test address:", testAddressId);
    console.log("Test product:", productId);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  async function createTestPayment() {
    const order = await orders.create(testUserId, {
      items: [
        {
          productId,
          quantity: 1,
        },
      ],
      addressId: testAddressId,
      paymentMethod: "online",
      agreedToTerms: true,
    } as any);

    const paymentResult = await payments.requestPayment(
      order.id,
      "zarinpal",
      testUserId,
    );

    return {
      orderId: order.id,
      paymentId: paymentResult.paymentId,
    };
  }

  async function agePayment(paymentId: number, minutes: number) {
    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        createdAt: new Date(Date.now() - minutes * 60 * 1000),
      },
    });
  }

  async function getOrder(orderId: number) {
    return prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });
  }

  function mockRecheck(
    mode: "pending" | "failed" | "success",
  ) {
    (payments as any).recheckPayment = async (paymentId: number) => {
      const payment = await prisma.payment.findUniqueOrThrow({
        where: { id: paymentId },
      });

      if (mode === "pending") {
        return {
          success: false,
          pending: true,
          failed: false,
          paymentId,
        };
      }

      if (mode === "failed") {
        await prisma.payment.update({
          where: { id: paymentId },
          data: { status: "FAILED" },
        });

        return {
          success: false,
          pending: false,
          failed: true,
          paymentId,
        };
      }

      // شبیه‌سازی پاسخ موفق درگاه پس از گذشت مهلت
      await prisma.$transaction([
        prisma.payment.update({
          where: { id: paymentId },
          data: {
            status: "PAID",
            paidAt: new Date(),
            referenceId: `TEST-REF-${paymentId}`,
          },
        }),
        prisma.order.update({
          where: { id: payment.orderId },
          data: {
            status: "PAID",
            paymentStatus: "PAID",
            paidAt: new Date(),
          },
        }),
      ]);

      return {
        success: true,
        paymentId,
      };
    };
  }

  it("پاسخ نامشخص بعد از ۱۰ دقیقه نباید سفارش را لغو کند", async () => {
    const { orderId, paymentId } = await createTestPayment();

    await agePayment(paymentId, 11);
    mockRecheck("pending");

    await orders.expireUnpaidOnlineOrders(100);

    const order = await getOrder(orderId);

    expect(order.status).not.toBe("CANCELLED");
    expect(order.paymentStatus).toBe("UNPAID");
  });

  it("شکست قطعی قبل از ۱۰ دقیقه نباید سفارش را لغو کند", async () => {
    const { orderId, paymentId } = await createTestPayment();

    await agePayment(paymentId, 5);
    mockRecheck("failed");

    await orders.expireUnpaidOnlineOrders(100);

    const order = await getOrder(orderId);

    expect(order.status).not.toBe("CANCELLED");
    expect(order.paymentStatus).toBe("UNPAID");
  });

  it("شکست قطعی بعد از ۱۰ دقیقه باید سفارش را لغو کند", async () => {
    const { orderId, paymentId } = await createTestPayment();

    await agePayment(paymentId, 11);
    mockRecheck("failed");

    await orders.expireUnpaidOnlineOrders(100);

    const order = await getOrder(orderId);

    expect(order.status).toBe("CANCELLED");
    expect(order.paymentStatus).toBe("UNPAID");
  });

  it("موفقیت پرداخت بعد از ۱۰ دقیقه باید بر لغو سفارش اولویت داشته باشد", async () => {
    const { orderId, paymentId } = await createTestPayment();

    await agePayment(paymentId, 11);
    mockRecheck("success");

    await orders.expireUnpaidOnlineOrders(100);

    const order = await getOrder(orderId);
    const payment = await prisma.payment.findUniqueOrThrow({
      where: { id: paymentId },
    });

    expect(payment.status).toBe("PAID");
    expect(order.paymentStatus).toBe("PAID");
    expect(order.status).toBe("PAID");
  });
});
