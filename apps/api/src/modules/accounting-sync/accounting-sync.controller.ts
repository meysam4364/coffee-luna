import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Query,
} from "@nestjs/common";
import { SiteConfigService } from '../site-config/site-config.service';
import { PrismaService } from "../../common/prisma.service";
import { ProductsService } from "../products/products.service";
import { AccountingStockDto } from "./dto/accounting-stock.dto";
import { AccountingInvoiceLineDto } from "./dto/accounting-invoice-line.dto";
import { AccountingReturnSaleLineDto } from "../products/dto/accounting-return-sale-line.dto";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

@Controller("accounting-sync")
export class AccountingSyncController {
  private readonly accountingApiKey = "12345";

  constructor(
    private readonly productsService: ProductsService,
    private readonly prisma: PrismaService,
    private siteConfigService: SiteConfigService,
  ) {}

  // =========================================================
  // PRODUCTS
  // =========================================================

  @Post("products")
  @HttpCode(HttpStatus.OK)
  async syncProducts(
    @Headers("x-accounting-key") apiKey: string,
    @Body() products: any[],
  ) {
    this.checkApiKey(apiKey);

    if (!Array.isArray(products)) {
      throw new HttpException(
        "Request body must be an array",
        HttpStatus.BAD_REQUEST,
      );
    }

    let created = 0;
    let updated = 0;
    let failed = 0;

    for (const product of products) {
      try {
        const result =
          await this.productsService.upsertFromAccounting(product);

        if (result.created) {
          created++;
        } else {
          updated++;
        }
      } catch (error) {
        failed++;

        console.error(
          "Accounting product sync error:",
          product?.code_kala,
          error,
        );
      }
    }

    return {
      success: failed === 0,
      received: products.length,
      created,
      updated,
      failed,
    };
  }

  // =========================================================
  // IMAGES
  // =========================================================

  @Post("images")
  @HttpCode(HttpStatus.OK)
  async syncImages(
    @Headers("x-accounting-key") apiKey: string,
    @Body() images: any[],
  ) {
    this.checkApiKey(apiKey);

    if (!Array.isArray(images)) {
      throw new HttpException(
        "Request body must be an array",
        HttpStatus.BAD_REQUEST,
      );
    }

    let updated = 0;
    let failed = 0;

    for (const image of images) {
      try {
        await this.productsService.updateImagesFromAccounting(image);

        updated++;
      } catch (error) {
        failed++;

        console.error(
          "Accounting image sync error:",
          image?.code_kala,
          error,
        );
      }
    }

    return {
      success: failed === 0,
      received: images.length,
      updated,
      failed,
    };
  }

  // =========================================================
  // STOCKS
  // =========================================================

  @Post("stocks")
  @HttpCode(HttpStatus.OK)
  async syncStocks(
    @Headers("x-accounting-key") apiKey: string,
    @Body() stocks: AccountingStockDto[],
  ) {
    this.checkApiKey(apiKey);

    if (!Array.isArray(stocks)) {
      throw new HttpException(
        "Request body must be an array",
        HttpStatus.BAD_REQUEST,
      );
    }

    let updated = 0;
    let failed = 0;

    for (const stock of stocks) {
      try {
        await this.productsService.updateStockFromAccounting(stock);

        updated++;
      } catch (error) {
        failed++;

        console.error(
          "Accounting stock sync error:",
          stock?.codekala,
          stock?.codeanbar,
        );
      }
    }

    return {
      success: failed === 0,
      received: stocks.length,
      updated,
      failed,
    };
  }

  // =========================================================
  // CUSTOMERS - GET PENDING
  // =========================================================

  @Get("customers/pending")
  @HttpCode(HttpStatus.OK)
  async getPendingCustomers(
    @Headers("x-accounting-key") apiKey: string,
    @Query("limit") limit?: string,
  ) {
    this.checkApiKey(apiKey);

    let take = Number(limit ?? 50);

    if (!Number.isFinite(take) || take <= 0) {
      take = 50;
    }

    // حداکثر 100 مشتری در هر درخواست
    take = Math.min(take, 100);

    const users = await this.prisma.user.findMany({
      where: {
        role: "CUSTOMER",
        codeHesab: null,
      },
      orderBy: {
        id: "asc",
      },
      take,
    });

    const customers: {
  id: number;
  name: string;
  family: string;
  phone: string;
  address: string;
}[] = [];

    for (const user of users) {
      const address = await this.prisma.address.findFirst({
        where: {
          userId: user.id,
          isDefault: true,
        },
        orderBy: {
          id: "desc",
        },
      });

      customers.push({
        id: user.id,
        name: user.name ?? "",
        family: user.family ?? "",
        phone: user.phone ?? "",
        address: address
          ? [
              address.province,
              address.city,
              address.addressText,
              address.postalCode
                ? `کدپستی: ${address.postalCode}`
                : "",
            ]
              .filter(Boolean)
              .join("، ")
          : "",
      });
    }

    return {
      success: true,
      count: customers.length,
      customers,
    };
  }

  // =========================================================
  // CUSTOMERS - SAVE RESULT
  // =========================================================

  @Post("customers/result")
  @HttpCode(HttpStatus.OK)
  async saveCustomerResult(
    @Headers("x-accounting-key") apiKey: string,
    @Body()
    body: {
      userId: number;
      success: boolean;
      codeCustom?: string;
      codeHesab?: string;
      errNo?: number;
      errMsg?: string;
    },
  ) {
    this.checkApiKey(apiKey);

    if (!body?.userId) {
      throw new HttpException(
        "userId is required",
        HttpStatus.BAD_REQUEST,
      );
    }

    const userId = Number(body.userId);

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        codeHesab: true,
      },
    });

    if (!user) {
      throw new HttpException(
        "User not found",
        HttpStatus.NOT_FOUND,
      );
    }

    // اگر قبلاً ثبت شده، دوباره تغییرش نده
    if (user.codeHesab) {
      return {
        success: true,
        alreadySynced: true,
        userId: user.id,
        codeHesab: user.codeHesab,
      };
    }

    // حسابداری اعلام کرده ثبت مشتری ناموفق بوده
    if (!body.success) {
      console.error(
        "Accounting customer sync failed:",
        {
          userId,
          errNo: body.errNo ?? 0,
          errMsg: body.errMsg ?? "",
        },
      );

      return {
        success: false,
        saved: false,
        userId,
        message: "Accounting customer creation failed",
      };
    }

    if (!body.codeHesab?.trim()) {
      throw new HttpException(
        "codeHesab is required when success=true",
        HttpStatus.BAD_REQUEST,
      );
    }

    const updatedUser = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        codeHesab: body.codeHesab.trim(),
      },
      select: {
        id: true,
        codeHesab: true,
      },
    });

    console.log(
      `Customer synced successfully. userId=${updatedUser.id}, ` +
        `codeHesab=${updatedUser.codeHesab}, ` +
        `codeCustom=${body.codeCustom ?? ""}`,
    );

    return {
      success: true,
      saved: true,
      userId: updatedUser.id,
      codeHesab: updatedUser.codeHesab,
    };
  }


@Post("customers")
@HttpCode(HttpStatus.OK)
async syncCustomers(
  @Headers("x-accounting-key") apiKey: string,
  @Body() customers: any[],
) {
  this.checkApiKey(apiKey);

  if (!Array.isArray(customers)) {
    throw new HttpException(
      "Request body must be an array",
      HttpStatus.BAD_REQUEST,
    );
  }

  const received = customers.length;
  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const customer of customers) {
    try {
      const codeHesab = String(
        customer?.code_hesab ?? ""
      ).trim();

      // بدون code_hesab، مشتری قابل شناسایی نیست
      if (!codeHesab) {
        skipped++;
        continue;
      }

      const name = String(
        customer?.name_custom ?? ""
      ).trim();

      const family = String(
        customer?.family_custom ?? ""
      ).trim();

      const phone = String(
        customer?.mobil_custom ?? ""
      ).trim();

      const existingUser = await this.prisma.user.findUnique({
        where: { codeHesab },
        select: { id: true },
      });


if (existingUser) {
  const phoneExists = phone
    ? await this.prisma.user.findUnique({
        where: { phone },
        select: { id: true },
      })
    : null;

  // اگر شماره برای کاربر دیگری است، شماره را تغییر نده
  const phoneBelongsToAnotherUser =
    phoneExists !== null &&
    phoneExists.id !== existingUser.id;

  await this.prisma.user.update({
    where: { id: existingUser.id },
    data: {
      ...(name ? { name } : {}),
      ...(family ? { family } : {}),
      ...(phone && !phoneBelongsToAnotherUser
        ? { phone }
        : {}),
    },
  });

  updated++;
} else {
  const phoneExists = phone
    ? await this.prisma.user.findUnique({
        where: { phone },
        select: { id: true },
      })
    : null;

  await this.prisma.user.create({
    data: {
      name: name || "مشتری",
      family,
      phone: phoneExists ? null : phone || null,
      codeHesab,
      password: "1",
      role: "CUSTOMER",
    },
  });

  created++;
}



} catch (error) {
  failed++;

  console.error(
    "Accounting customer sync error:",
    JSON.stringify({
      code_hesab: customer?.code_hesab,
      code_custom: customer?.code_custom,
      name_custom: customer?.name_custom,
      mobil_custom: customer?.mobil_custom,
      error:
        error instanceof Error
          ? error.message
          : String(error),
    }),
  );
}

  }

  return {
    success: failed === 0,
    received,
    created,
    updated,
    skipped,
    failed,
  };
}

@Post("return-sale-lines")
@HttpCode(HttpStatus.OK)
async syncReturnSaleLines(
  @Headers("x-accounting-key") apiKey: string,
  @Body() lines: AccountingReturnSaleLineDto[],
) {
  this.checkApiKey(apiKey);

  if (!Array.isArray(lines)) {
    throw new HttpException(
      "Request body must be an array",
      HttpStatus.BAD_REQUEST,
    );
  }

  const results: Array<Record<string, unknown>> = [];

  for (const line of lines) {
    try {
      if (
        !line ||
        typeof line !== "object" ||
        Array.isArray(line)
      ) {
        results.push({
          success: false,
          error: "Each return sale line must be an object",
        });
        continue;
      }

      const dto = plainToInstance(
  AccountingReturnSaleLineDto,
  line,
) as AccountingReturnSaleLineDto;

      const validationErrors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });

      if (validationErrors.length > 0) {
        results.push({
          success: false,
          invoiceNumber: dto.invoiceNumber,
          referenceNumber: dto.referenceNumber,
          error: validationErrors
            .flatMap((e) =>
              Object.values(e.constraints ?? {}),
            )
            .join("; "),
        });
        continue;
      }

      const result =
        await this.productsService.processAccountingReturnSaleLine(dto);

      results.push(result);
    } catch (error) {
      results.push({
        success: false,
        invoiceNumber: line?.invoiceNumber,
        referenceNumber: line?.referenceNumber,
        error:
          error instanceof Error
            ? error.message
            : String(error),
      });
    }
  }

  const failed = results.filter(
    (result) => result.success !== true,
  ).length;

  return {
    success: failed === 0,
    received: lines.length,
    processed: results.length - failed,
    failed,
    results,
  };
}


@Post("invoice-lines")
@HttpCode(HttpStatus.OK)
async syncInvoiceLines(
  @Headers("x-accounting-key") apiKey: string,
  @Body() lines: AccountingInvoiceLineDto[],
) {
  this.checkApiKey(apiKey);

  if (!Array.isArray(lines)) {
    throw new HttpException(
      "Request body must be an array",
      HttpStatus.BAD_REQUEST,
    );
  }


const results: Array<Record<string, unknown>> = [];

for (const line of lines) {
  try {
    if (
      !line ||
      typeof line !== "object" ||
      Array.isArray(line)
    ) {
      results.push({
        success: false,
        error: "Each invoice line must be an object",
      });
      continue;
    }

    const dto = plainToInstance(
      AccountingInvoiceLineDto,
      line,
    );

    const validationErrors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (validationErrors.length > 0) {
      results.push({
        success: false,
        invoiceNumber: dto.invoiceNumber,
        referenceNumber: dto.referenceNumber,
        error: validationErrors
          .flatMap((e) =>
            Object.values(e.constraints ?? {}),
          )
          .join("; "),
      });
      continue;
    }

    const result =
      await this.productsService.processAccountingInvoiceLine(dto);

    results.push(result);
  } catch (error) {
    results.push({
      success: false,
      invoiceNumber: line?.invoiceNumber,
      referenceNumber: line?.referenceNumber,
      error:
        error instanceof Error
          ? error.message
          : String(error),
    });
  }
}


  const failed = results.filter(
    (result) => result.success !== true,
  ).length;

  return {
    success: failed === 0,
    received: lines.length,
    processed: results.length - failed,
    failed,
    results,
  };
}


  // =========================================================
  // API KEY
  // =========================================================

  private checkApiKey(apiKey: string) {
    if (!apiKey || apiKey !== this.accountingApiKey) {
      throw new HttpException(
        "Invalid accounting API key",
        HttpStatus.UNAUTHORIZED,
      );
    }
  }


@Get("orders/pending")
@HttpCode(HttpStatus.OK)
async getPendingOrders(
  @Headers("x-accounting-key") apiKey: string,
  @Query("limit") limit?: string,
) {
  this.checkApiKey(apiKey);

  let take = Number(limit ?? 20);

  if (!Number.isFinite(take) || take <= 0) {
    take = 20;
  }

  take = Math.min(take, 50);

  // =========================================
  // کد کالای هزینه ارسال از تنظیمات سایت
  // =========================================

  const shippingProductCode =
  (await this.siteConfigService.get('shipping_product_code')).trim();

  // =========================================
  // سفارش‌های ارسال‌نشده به حسابداری
  // =========================================

  const orders = await this.prisma.order.findMany({
    where: {
  accountingSynced: false,
  OR: [
    {
      paymentMethod: {
        equals: "cod",
        mode: "insensitive",
      },
    },
    {
      paymentType: {
        equals: "COD",
        mode: "insensitive",
      },
    },
    {
      paymentStatus: "PAID",
    },
  ],
},

    orderBy: {
      id: "asc",
    },

    take,

    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      notes: true,
      paymentType: true,
      paymentStatus: true,
      paymentMethod: true,
      codeHesabJari: true,
      shippingPaymentType: true,
      shippingCost: true,
      discount: true,

      user: {
        select: {
          id: true,
          name: true,
          family: true,
          phone: true,
          codeHesab: true,
        },
      },

      items: {
        orderBy: {
          id: "asc",
        },

        select: {
          variantId: true,
          id: true,
          productId: true,
          quantity: true,
          price: true,
          basePrice: true,
          total: true,
          description:true,
          product: {
            select: {
              id: true,
              title: true,
              accountingCode: true,
              accountingTaxPercent: true,
              price: true,
              accountingPrice: true,
              
            },
          },
        },
      },
    },
  });

  // =========================================
  // ساخت خروجی
  // =========================================

  const result = orders.map((order) => {
    const items = order.items.map((item, index) => {
      const originalPrice = Number(
  item.basePrice ?? item.product.accountingPrice ?? item.product.price,
);
      const finalPrice = Number(item.price);

      return {
        id: item.id,

        row: index + 1,

        accountingCode:
          item.product.accountingCode ?? "",

        productId:
          item.productId,

        productTitle:
          item.product.title,

          accountingTaxPercent:
  item.product.accountingTaxPercent ?? 0,

        quantity:
          item.quantity,
          

        // قیمت اصلی کالا
        price:
          originalPrice,

        // قیمت نهایی بعد از تخفیف
        salePrice:
          finalPrice,

        total:
          Number(item.total),

          description: item.description
      };
    });

    // =========================================
    // اضافه کردن هزینه ارسال به عنوان یک آیتم
    // =========================================

    const shippingCost =
  Number(order.shippingCost ?? 0);


const isShippingPrepaid =
  order.shippingPaymentType !== "CASH_ON_DELIVERY";

if (isShippingPrepaid && shippingCost > 0) {

      // اگر هزینه ارسال داریم ولی کد کالا تعریف نشده
      if (!shippingProductCode.trim()) {
        throw new HttpException(
          "کد کالای هزینه ارسال در تنظیمات حسابداری ثبت نشده است.",
          HttpStatus.BAD_REQUEST,
        );
      }

      items.push({
        id: 0,

        row:
          items.length + 1,

        accountingCode:
          shippingProductCode.trim(),

        productId:
          0,

        productTitle:
          "هزینه ارسال",

          accountingTaxPercent:
          0,

        quantity:
          1,

        // هزینه ارسال
        price:
          shippingCost,

        salePrice:
          shippingCost,

        total:
          shippingCost,
          description:"هزینه ارسال"
      });
    }

    return {
      id:
        order.id,

      orderNumber:
        order.orderNumber,

        notes: order.notes ?? "",

      codeHesab:
        order.user.codeHesab ?? "",

      customerName:
        `${order.user.name ?? ""} ${order.user.family ?? ""}`.trim(),

      date:
        order.createdAt.toISOString(),

      paymentType:
        order.paymentType ?? "COD",
        couponDiscount:
  Number(order.discount ?? 0),

      codeHesabJari:
        order.codeHesabJari ?? "",

      items,
    };
  });

  return {
    success: true,

    count:
      result.length,

    orders:
      result,
  };
}

@Post("orders/result")
@HttpCode(HttpStatus.OK)
async receiveOrderResult(
  @Headers("x-accounting-key") apiKey: string,
  @Body()
  body: {
    orderId: number;
    success: boolean;
    shom?: number;
    errNo?: number;
    errMsg?: string;
  },
) {
  this.checkApiKey(apiKey);


  const order = await this.prisma.order.findUnique({
    where: {
      id: body.orderId,
    },
  });

  if (!order) {
    throw new HttpException(
      "Order not found",
      HttpStatus.NOT_FOUND,
    );
  }

  if (order.accountingSynced) {
    return {
      success: true,
      alreadySynced: true,
      accountingShom: order.accountingShom,
    };
  }

  if (!body.success) {
    console.error("Accounting order sync failed:", {
      orderId: body.orderId,
      errNo: body.errNo,
      errMsg: body.errMsg,
    });

    return {
      success: true,
      synced: false,
      message: "Failure result received",
    };
  }

  if (!body.shom || body.shom <= 0) {
    throw new HttpException(
      "Invalid accounting Shom",
      HttpStatus.BAD_REQUEST,
    );
  }

  await this.prisma.order.update({
    where: {
      id: body.orderId,
    },
    data: {
      accountingSynced: true,
      accountingShom: body.shom,
      accountingSyncedAt: new Date(),
    },
  });

  return {
    success: true,
    synced: true,
    accountingShom: body.shom,
  };
}
}