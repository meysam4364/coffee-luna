import {
  Injectable,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { AccountingClientService } from "./accounting-client.service";
import {
  AccountingProduct,
  AccountingStockItem,
} from "./types/accounting.types";

@Injectable()
export class AccountingService {
  private readonly logger = new Logger(AccountingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly accountingClient: AccountingClientService,
  ) {}

  private normalizeString(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }

    const result = String(value).trim();

    return result ? result : null;
  }

  private toDate(value: unknown): Date | null {
    if (!value) return null;

    const date = new Date(String(value));

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date;
  }

  private slugify(text: string): string {
    return text
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^\u0600-\u06FFa-z0-9-]/gi, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  private async generateAccountingSlug(
    name: string,
    accountingCode: string,
  ): Promise<string> {
    const base =
      this.slugify(name) || `product-${accountingCode}`;

    const baseWithCode = `${base}-${accountingCode}`;

    const existing = await this.prisma.product.findUnique({
      where: {
        slug: baseWithCode,
      },
      select: {
        id: true,
      },
    });

    if (!existing) {
      return baseWithCode;
    }

    let counter = 1;

    while (true) {
      const candidate = `${baseWithCode}-${counter}`;

      const found = await this.prisma.product.findUnique({
        where: {
          slug: candidate,
        },
        select: {
          id: true,
        },
      });

      if (!found) {
        return candidate;
      }

      counter++;
    }
  }


private async findOrCreateCategory(
  product: AccountingProduct,
) {
  const parentCode = String(
    product.code_kala_group ?? "",
  ).trim();

  // پیدا کردن یا ساخت گروه اول
  const parentAccountingCode =
    parentCode && parentCode !== "0"
      ? parentCode
      : "0";

  const parentName =
    this.normalizeString(product.name_kala_group) ||
    "سایر محصولات";

  let parent = await this.prisma.category.findUnique({
    where: {
      accountingCode: parentAccountingCode,
    },
  });

  if (!parent) {
    const parentSlugBase =
      this.slugify(parentName) ||
      `accounting-category-${parentAccountingCode}`;

    let parentSlug =
      `accounting-${parentAccountingCode}-${parentSlugBase}`;

    const parentSlugExists =
      await this.prisma.category.findUnique({
        where: { slug: parentSlug },
      });

    if (parentSlugExists) {
      parentSlug =
        `accounting-${parentAccountingCode}`;
    }

    parent = await this.prisma.category.create({
      data: {
        accountingCode: parentAccountingCode,
        name: parentName,
        slug: parentSlug,
      },
    });
  }

  // اگر گروه دوم تعریف نشده، کالا در گروه اول قرار می‌گیرد.
  const childCode = String(
    product.code_kala_group2 ?? "",
  ).trim();

  const childName =
    this.normalizeString(product.name_kala_group2);

  if (
    !childCode ||
    childCode === "0" ||
    !childName
  ) {
    return parent;
  }

  // کد گروه دوم با توجه به والد ساخته می‌شود
  // تا کدهای مشابه در گروه‌های اصلی مختلف تداخل نکنند.
  const childAccountingCode =
    `g2:${parentAccountingCode}:${childCode}`;

  let child = await this.prisma.category.findUnique({
    where: {
      accountingCode: childAccountingCode,
    },
  });

  const childSlugBase =
    this.slugify(childName) ||
    `accounting-subcategory-${childCode}`;

  let childSlug =
    `accounting-${parentAccountingCode}-${childCode}-${childSlugBase}`;

  const childSlugExists =
    await this.prisma.category.findUnique({
      where: { slug: childSlug },
    });

  if (
    childSlugExists &&
    childSlugExists.id !== child?.id
  ) {
    childSlug =
      `accounting-${parentAccountingCode}-${childCode}`;
  }

  if (child) {
    // اگر والد گروه دوم تغییر کرده باشد، اصلاح می‌شود.
    if (
      child.parentId !== parent.id ||
      child.name !== childName
    ) {
      child = await this.prisma.category.update({
        where: { id: child.id },
        data: {
          name: childName,
          parentId: parent.id,
        },
      });
    }

    return child;
  }

  return this.prisma.category.create({
    data: {
      accountingCode: childAccountingCode,
      name: childName,
      slug: childSlug,
      parentId: parent.id,
    },
  });
}


  private async syncProduct(
    item: AccountingProduct,
  ) {
    const accountingCode = String(item.code_kala);

    if (!item.code_kala || !item.name_kala) {
      throw new Error(
        `Invalid accounting product: ${JSON.stringify(item)}`,
      );
    }

    const category = await this.findOrCreateCategory(item);

    const barcode =
      this.normalizeString(item.barcode_kala);

    const modifiedAt =
      this.toDate(item.LastModified2 || item.LastModified);

    /*
     * Mapping قیمت:
     *
     * accountingPrice = قیمت بدون مالیات
     * price           = قیمت با مالیات
     *
     * این قسمت بر اساس نمونه‌ای که از API حسابداری دادی نوشته شده.
     * اگر PriceSale1 در کسب‌وکار شما قیمت نهایی است،
     * فقط همین دو خط را تغییر می‌دهیم.
     */

const accountingPrice = Number(item.PriceSale1 || 0);

const taxPercent =
  item.maleyatkala !== undefined &&
  item.maleyatkala !== null &&
  Number.isFinite(Number(item.maleyatkala))
    ? Number(item.maleyatkala)
    : null;

const priceWithTax = Number(item.pricesale1withtax);

const finalPrice =
  item.pricesale1withtax !== undefined &&
  item.pricesale1withtax !== null &&
  Number.isFinite(priceWithTax) &&
  priceWithTax > 0
    ? Math.round(priceWithTax)
    : Math.round(
        accountingPrice * (1 + (taxPercent ?? 0) / 100),
      );


    const isActive = item.DisplayWeb !== false 
    const description = item.name2_kala
    const height = item.ertefaekala
    const width = item.arzekala
    const length = item.tolkala
    const weight = item.vazn_kala


    const existing =
      await this.prisma.product.findUnique({
        where: {
          accountingCode,
        },
        select: {
          id: true,
          slug: true,
          images: true,
        },
      });

    if (existing) {
      return this.prisma.product.update({
        where: {
          id: existing.id,
        },
        data: {
          title: item.name_kala,
          barcode,

          categoryId: category.id,

          price: finalPrice,
          accountingPrice,
          accountingTaxPercent: taxPercent,

          accountingLastModified: modifiedAt,
          accountingSyncedAt: new Date(),
          height,
          width,
          length,
          weight,
          isActive,
          description,
          status:
            Number(item.qtyinbox_kala || 0) > 0
              ? "IN_STOCK"
              : "OUT_OF_STOCK",
        },
      });
    }

    const slug =
      await this.generateAccountingSlug(
        item.name_kala,
        accountingCode,
      );

    return this.prisma.product.create({
      data: {
        title: item.name_kala,
        slug,
        accountingCode,

        barcode,

        categoryId: category.id,

        price: finalPrice,
        accountingPrice,
        accountingTaxPercent: taxPercent,

        accountingLastModified: modifiedAt,
        accountingSyncedAt: new Date(),
          height,
          width,
          length,
          weight,
        isActive,
        description,

        type: "SIMPLE",
        publishStatus: "PUBLISHED",

        stock: 0,

        status: "OUT_OF_STOCK",

        images: [],
        tags: [],
        attributes: {},
        relatedProductIds: [],
      },
    });
  }

  async fullProductSync() {
    const startedAt = new Date();

    await this.setSyncState({
      syncType: "products",
      lastSyncAt: startedAt,
    });

    try {
      const products =
        await this.accountingClient.getAllProducts();

      let success = 0;
      let failed = 0;

      for (const product of products) {
        try {
          await this.syncProduct(product);
          success++;
        } catch (error: any) {
          failed++;

          this.logger.error(
            `Product sync failed for ${product.code_kala}: ${error.message}`,
          );
        }
      }

      await this.markSyncSuccess(
        "products",
        startedAt,
      );

      return {
        total: products.length,
        success,
        failed,
      };
    } catch (error: any) {
      await this.markSyncError(
        "products",
        error.message,
      );

      throw error;
    }
  }

  async incrementalProductSync() {
    const state =
      await this.prisma.accountingSyncState.findUnique({
        where: {
          syncType: "products",
        },
      });

    /*
     * اگر اولین بار است،
     * از زمان بسیار قدیمی شروع می‌کنیم.
     */
    let after =
      state?.lastSuccessfulAt ||
      new Date("2000-01-01T00:00:00.000Z");

    /*
     * چند ثانیه overlap برای جلوگیری از از دست رفتن
     * رکوردهایی که timestamp یکسان دارند.
     */
    after = new Date(
      after.getTime() - 5000,
    );

    const products =
      await this.accountingClient.getModifiedProducts(after);

    let success = 0;
    let failed = 0;

    let newestModified: Date | null = null;

    for (const product of products) {
      try {
        await this.syncProduct(product);

        success++;

        const modified =
          this.toDate(
            product.LastModified2 ||
              product.LastModified,
          );

        if (
          modified &&
          (!newestModified ||
            modified > newestModified)
        ) {
          newestModified = modified;
        }
      } catch (error: any) {
        failed++;

        this.logger.error(
          `Incremental product sync failed for ${product.code_kala}: ${error.message}`,
        );
      }
    }

    if (newestModified) {
      await this.prisma.accountingSyncState.upsert({
        where: {
          syncType: "products",
        },
        update: {
          lastSuccessfulAt: newestModified,
          lastSyncAt: new Date(),
          lastError: failed
            ? `${failed} products failed`
            : null,
        },
        create: {
          syncType: "products",
          lastSuccessfulAt: newestModified,
          lastSyncAt: new Date(),
          lastError: failed
            ? `${failed} products failed`
            : null,
        },
      });
    }

    return {
      total: products.length,
      success,
      failed,
      after,
      newestModified,
    };
  }

async syncStock() {
  console.log("🔥🔥🔥 A - SYNC STOCK CALLED 🔥🔥🔥");

  console.log(
    "🔥🔥🔥 B - accountingClient:",
    this.accountingClient?.constructor?.name,
  );

  const stock = await this.accountingClient.getAllStock();

  console.log("🔥🔥🔥 C - STOCK RESULT:", stock.length);

  console.log(
    "🔥🔥🔥 D - SAMPLE:",
    JSON.stringify(stock.slice(0, 3)),
  );


    let success = 0;
    let failed = 0;

    /*
     * ابتدا موجودی‌های برگشتی را Upsert می‌کنیم.
     */
    for (const item of stock) {
      try {
        await this.syncStockItem(item);
        success++;
      } catch (error: any) {
        failed++;

        this.logger.error(
          `Stock sync failed for ${item.codekala}/${item.codeanbar}: ${error.message}`,
        );
      }
    }

    /*
     * بعد از Sync، موجودی کلی هر محصول را محاسبه می‌کنیم.
     */
    const products =
      await this.prisma.product.findMany({
        where: {
          accountingCode: {
            not: null,
          },
        },
        select: {
          id: true,
          accountingCode: true,
        },
      });

    for (const product of products) {
      const rows =
        await this.prisma.accountingStock.findMany({
          where: {
            productId: product.id,
          },
          select: {
            quantity: true,
          },
        });

      const total = rows.reduce(
        (sum, row) =>
          sum + Number(row.quantity),
        0,
      );

      await this.prisma.product.update({
        where: {
          id: product.id,
        },
        data: {
          stock: Math.max(0, Math.floor(total)),
          status:
            total > 0
              ? "IN_STOCK"
              : "OUT_OF_STOCK",
        },
      });
    }

    await this.markSyncSuccess(
      "stock",
      new Date(),
    );

    return {
      total: stock.length,
      success,
      failed,
    };
  }

  private async syncStockItem(
    item: AccountingStockItem,
  ) {
    const accountingCode =
      String(item.codekala);

    const warehouseCode =
      String(item.codeanbar);

    const product =
      await this.prisma.product.findUnique({
        where: {
          accountingCode,
        },
        select: {
          id: true,
        },
      });

    /*
     * ممکن است موجودی کالایی قبل از Sync کالا
     * دریافت شود. در این حالت آن را نادیده می‌گیریم.
     */
    if (!product) {
      this.logger.warn(
        `Stock received for unknown product ${accountingCode}`,
      );

      return null;
    }

    return this.prisma.accountingStock.upsert({
      where: {
        accountingCode_warehouseCode: {
          accountingCode,
          warehouseCode,
        },
      },
      update: {
        basteh: Number(item.basteh || 0),
        joz: Number(item.joz || 0),
        quantity: Number(item.qty || 0),
      },
      create: {
        accountingCode,
        warehouseCode,

        basteh: Number(item.basteh || 0),
        joz: Number(item.joz || 0),
        quantity: Number(item.qty || 0),

        productId: product.id,
      },
    });
  }

  private async setSyncState(data: {
    syncType: string;
    lastSyncAt: Date;
  }) {
    await this.prisma.accountingSyncState.upsert({
      where: {
        syncType: data.syncType,
      },
      update: {
        lastSyncAt: data.lastSyncAt,
      },
      create: {
        syncType: data.syncType,
        lastSyncAt: data.lastSyncAt,
      },
    });
  }

  private async markSyncSuccess(
    syncType: string,
    date: Date,
  ) {
    await this.prisma.accountingSyncState.upsert({
      where: {
        syncType,
      },
      update: {
        lastSyncAt: date,
        lastSuccessfulAt: date,
        lastError: null,
      },
      create: {
        syncType,
        lastSyncAt: date,
        lastSuccessfulAt: date,
        lastError: null,
      },
    });
  }

  private async markSyncError(
    syncType: string,
    error: string,
  ) {
    await this.prisma.accountingSyncState.upsert({
      where: {
        syncType,
      },
      update: {
        lastError: error,
        lastSyncAt: new Date(),
      },
      create: {
        syncType,
        lastError: error,
        lastSyncAt: new Date(),
      },
    });
  }
}