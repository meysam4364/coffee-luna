import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { ProductStatus, ProductPublishStatus } from "@prisma/client";
import { CreateProductDto, UpdateProductDto } from "./dto/create-product.dto";
import { join } from "path";
import { mkdir, writeFile } from "fs/promises";

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  private toSlug(text: string): string {
    return text
      .trim()
      .toLowerCase()
      .replace(/[^\w\s\-ًٌٍَُِْآا-ی]/g, "")
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  private async generateUniqueSlug(
    base: string,
    excludeId?: number,
  ): Promise<string> {
    let slug = this.toSlug(base);
    if (!slug) slug = "product";

    let counter = 0;
    let candidate = slug;
    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { slug: candidate },
      });
      if (!existing || (excludeId && existing.id === excludeId))
        return candidate;
      counter++;
      candidate = `${slug}-${counter}`;
    }
  }

  private parseImages(images: any): { url: string; alt?: string }[] {
    if (!images) return [];
    if (typeof images === "string") {
      try {
        const parsed = JSON.parse(images);
        return Array.isArray(parsed)
          ? parsed.map((item: any) => {
              if (typeof item === "string") return { url: item, alt: "" };
              return { url: item.url || "", alt: item.alt || "" };
            })
          : [];
      } catch {
        return [];
      }
    }
    if (Array.isArray(images)) {
      return images.map((item: any) => {
        if (typeof item === "string") return { url: item, alt: "" };
        return { url: item.url || "", alt: item.alt || "" };
      });
    }
    return [];
  }

  private normalizeImages(images: any): { url: string; alt?: string }[] {
    return this.parseImages(images);
  }

  private transform(product: any) {
    if (!product) return product;
    if (Array.isArray(product)) {
      return product.map((p) => this.transform(p));
    }

    product.images = this.parseImages(product.images);

    if (product.tags && typeof product.tags === "string") {
      try {
        product.tags = JSON.parse(product.tags);
      } catch {
        product.tags = [];
      }
    }
    if (
      product.relatedProductIds &&
      typeof product.relatedProductIds === "string"
    ) {
      try {
        product.relatedProductIds = JSON.parse(product.relatedProductIds);
      } catch {
        product.relatedProductIds = [];
      }
    }

    if (product.variants) {
      for (const v of product.variants) {
        v.images = this.parseImages(v.images);
        if (typeof v.attributes === "string") {
          try {
            v.attributes = JSON.parse(v.attributes);
          } catch {
            v.attributes = {};
          }
        }
      }
    }
    if (product.attrDefs) {
      for (const a of product.attrDefs) {
        if (typeof a.values === "string") {
          try {
            a.values = JSON.parse(a.values);
          } catch {
            a.values = [];
          }
        }
      }
    }
    if (product.specifications) {
      for (const s of product.specifications) {
        // Already parsed from relation
      }
    }
    if (product.categories) {
      product.categories = product.categories.map(
        (pc: any) => pc.category || pc,
      );
    }

    return product;
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    take?: number;
    search?: string;
    categoryId?: number;
    brandId?: number;
    shopId?: number;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    inStock?: string;
    type?: string;
    status?: string;
    publishStatus?: string;
    sort?: string;
    hasDiscount?: string;
    tags?: string;
    isActive?: string;
    includeExpired?: string;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.take || query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const conditions: any[] = [];

    // مخفی کردن محصولات ناموجود بر اساس تنظیمات فروشگاه
const outOfStockSetting = await this.prisma.siteConfig.findUnique({
  where: { key: "show_out_of_stock" },
});

if (outOfStockSetting?.value === "false") {
  conditions.push({
    stock: { gt: 0 },
    status: ProductStatus.IN_STOCK,
  });
}

    if (query.search) {
      conditions.push({
        OR: [
          { title: { contains: query.search } },
          { shortDescription: { contains: query.search } },
          { description: { contains: query.search } },
          { sku: { contains: query.search } },
        ],
      });
    }

    if (query.categoryId) {
      const categoryId = Number(query.categoryId);

      if (Number.isInteger(categoryId) && categoryId > 0) {
        // پیدا کردن تمام زیر‌دسته‌ها، در هر عمقی
        const allCategories = await this.prisma.category.findMany({
          select: {
            id: true,
            parentId: true,
          },
        });

        const childrenByParent = new Map<number, number[]>();

        for (const category of allCategories) {
          if (category.parentId !== null) {
            const children = childrenByParent.get(category.parentId) ?? [];
            children.push(category.id);
            childrenByParent.set(category.parentId, children);
          }
        }

        const categoryIds = new Set<number>([categoryId]);
        const stack = [categoryId];

        while (stack.length > 0) {
          const currentId = stack.pop()!;

          for (const childId of childrenByParent.get(currentId) ?? []) {
            if (!categoryIds.has(childId)) {
              categoryIds.add(childId);
              stack.push(childId);
            }
          }
        }

        // محصولات دسته انتخاب‌شده و تمام زیر‌دسته‌های آن
        conditions.push({
          OR: [
            { categoryId: { in: [...categoryIds] } },
            {
              categories: {
                some: {
                  categoryId: { in: [...categoryIds] },
                },
              },
            },
          ],
        });
      }
    }
    if (query.brandId) {
      conditions.push({ brandId: Number(query.brandId) });
    }

    if (query.shopId) {
      conditions.push({ shopId: Number(query.shopId) });
    }

    if (query.type) {
      conditions.push({ type: query.type });
    }

    if (query.status) {
      conditions.push({ status: query.status });
    }

    if (query.publishStatus) {
      conditions.push({ publishStatus: query.publishStatus });
    }

    if (query.hasDiscount === "true") {
      const now = new Date();

      conditions.push({
        salePrice: {
          not: null,
        },
      });

      conditions.push({
        AND: [
          {
            OR: [{ discountStartAt: null }, { discountStartAt: { lte: now } }],
          },
          {
            OR: [{ discountEndAt: null }, { discountEndAt: { gte: now } }],
          },
        ],
      });
    }

    if (query.inStock === "true") {
      conditions.push({ stock: { gt: 0 }, status: ProductStatus.IN_STOCK });
    }

    if (query.minRating) {
      conditions.push({ averageRating: { gte: query.minRating } });
    }

    const priceFilter: any = {};
    if (query.minPrice) priceFilter.gte = Number(query.minPrice);
    if (query.maxPrice) priceFilter.lte = Number(query.maxPrice);
    if (Object.keys(priceFilter).length > 0) {
      conditions.push({
        OR: [{ price: priceFilter }, { salePrice: priceFilter }],
      });
    }

    const where: any = {};
    if (query.publishStatus) {
      where.publishStatus = query.publishStatus;
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive === "true";
    } else if (!query.publishStatus) {
      where.isActive = true;
      where.publishStatus = ProductPublishStatus.PUBLISHED;
    }
    if (conditions.length > 0) {
      where.AND = conditions;
    }

    let orderBy: any;
    if (query.sort === "cheapest" || query.sort === "price_asc") {
      orderBy = [
        { salePrice: { sort: "asc", nulls: "last" } },
        { price: "asc" },
      ];
    } else if (query.sort === "expensive" || query.sort === "price_desc") {
      orderBy = [
        { salePrice: { sort: "desc", nulls: "last" } },
        { price: "desc" },
      ];
    } else if (query.sort === "newest") {
      orderBy = { createdAt: "desc" };
    } else if (query.sort === "oldest") {
      orderBy = { createdAt: "asc" };
    } else if (query.sort === "best_selling") {
      orderBy = { numReviews: "desc" };
    } else if (query.sort === "top_rated" || query.sort === "popular") {
      orderBy = [{ averageRating: "desc" }, { numReviews: "desc" }];
    } else {
      orderBy = { createdAt: "desc" };
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          shop: { select: { id: true, name: true, slug: true } },
          _count: { select: { reviews: true } },
          variants: {
            where: { isActive: true },
            select: {
              id: true,
              name: true,
              price: true,
              stock: true,
              attributes: true,
              images: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: this.transform(products),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        brand: true,
        shop: { include: { owner: { select: { id: true, name: true } } } },
        reviews: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: "desc" },
        },
        variants: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
        attrDefs: true,
        specifications: { orderBy: { sortOrder: "asc" } },
        categories: {
          include: { category: true },
        },
      },
    });

    if (!product) throw new NotFoundException("Product not found");
    return this.transform(product);
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        brand: true,
        shop: { include: { owner: { select: { id: true, name: true } } } },
        reviews: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: "desc" },
        },
        variants: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
        attrDefs: true,
        specifications: { orderBy: { sortOrder: "asc" } },
        categories: {
          include: { category: true },
        },
      },
    });

    if (!product) throw new NotFoundException("Product not found");
    return this.transform(product);
  }

  async create(dto: CreateProductDto) {
    // Auto-generate slug
    const slug = dto.slug
      ? this.toSlug(dto.slug)
      : await this.generateUniqueSlug(dto.title);

    // Validate slug uniqueness
    const existingSlug = await this.prisma.product.findUnique({
      where: { slug },
    });
    if (existingSlug) {
      throw new ConflictException(`Slug "${slug}" already exists`);
    }

    // Validate SKU uniqueness
    if (dto.sku) {
      const existingSku = await this.prisma.product.findFirst({
        where: { sku: dto.sku },
      });
      if (existingSku)
        throw new ConflictException(`SKU "${dto.sku}" already exists`);
    }

    // Validate barcode uniqueness
    if (dto.barcode) {
      const existingBarcode = await this.prisma.product.findFirst({
        where: { barcode: dto.barcode },
      });
      if (existingBarcode)
        throw new ConflictException(`Barcode "${dto.barcode}" already exists`);
    }

    // Validate salePrice < price
    if (dto.salePrice !== undefined && dto.salePrice >= dto.price) {
      throw new BadRequestException(
        "Sale price must be less than regular price",
      );
    }

    // Validate discount dates
    if (dto.discountStartAt && dto.discountEndAt) {
      const start = new Date(dto.discountStartAt);
      const end = new Date(dto.discountEndAt);
      if (start >= end) {
        throw new BadRequestException(
          "Discount start date must be before end date",
        );
      }
    }

    // Calculate discount percent if not provided but salePrice is
    let discountPercent = dto.discountPercent;
    if (
      discountPercent === undefined &&
      dto.salePrice !== undefined &&
      dto.price > 0
    ) {
      discountPercent = Math.round(
        ((dto.price - dto.salePrice) / dto.price) * 100,
      );
    }

    const {
      variants: variantsData,
      attrDefs: attrDefsData,
      specifications: specsData,
      categories: extraCategories,
      images,
      tags,
      relatedProductIds,
      ...rest
    } = dto as any;

  const data: any = {
  ...rest,
  slug,
  discountPercent,
  discountStartAt: dto.discountStartAt
    ? new Date(dto.discountStartAt)
    : null,
  discountEndAt: dto.discountEndAt
    ? new Date(dto.discountEndAt)
    : null,
  images: this.normalizeImages(images),
  tags: tags || [],
  relatedProductIds: relatedProductIds || [],
};

    return this.transform(
      this.prisma.$transaction(async (tx) => {
        const product = await tx.product.create({ data });

        // Create attribute definitions
        if (attrDefsData && attrDefsData.length > 0) {
          await tx.productAttribute.createMany({
            data: attrDefsData.map((a: any) => ({
              productId: product.id,
              name: a.name,
              values: a.values || [],
            })),
          });
        }

        // Create variants
        if (variantsData && variantsData.length > 0) {
          for (const v of variantsData) {
            await tx.productVariant.create({
              data: {
                colorCode: v.colorCode ?? null,
                sizeCode: v.sizeCode ?? null,
                productId: product.id,
                name: v.name,
                sku: v.sku || null,
                price: v.price || null,
                stock: v.stock || 0,
                attributes:
                  typeof v.attributes === "object"
                    ? v.attributes
                    : v.attributes || {},
                images: this.normalizeImages(v.images),
                isActive: v.isActive ?? true,
              },
            });
          }
        }

        // Create specifications
        if (specsData && specsData.length > 0) {
          await tx.productSpecification.createMany({
            data: specsData.map((s: any, idx: number) => ({
              productId: product.id,
              name: s.name,
              value: s.value,
              sortOrder: s.sortOrder ?? idx,
            })),
          });
        }

        // Create additional category assignments
        if (extraCategories && extraCategories.length > 0) {
          const allCategoryIds = [
            ...new Set([dto.categoryId, ...extraCategories]),
          ];
          await tx.productCategory.createMany({
            data: allCategoryIds.map((catId: number) => ({
              productId: product.id,
              categoryId: catId,
            })),
          });
        }

        return product;
      }),
    );
  }

  async update(id: number, dto: UpdateProductDto) {
    await this.findById(id);

    const {
      variants: variantsData,
      attrDefs: attrDefsData,
      specifications: specsData,
      categories: extraCategories,
      images,
      tags,
      relatedProductIds,
      ...rest
    } = dto as any;
    const data: any = { ...rest };
    if (data.discountStartAt) {
      data.discountStartAt = new Date(data.discountStartAt);
    }

    if (data.discountEndAt) {
      data.discountEndAt = new Date(data.discountEndAt);
    }

    if (relatedProductIds !== undefined) {
      data.relatedProductIds = relatedProductIds;
    }

    // Handle slug
    if (data.slug) {
      data.slug = this.toSlug(data.slug);
      const existingSlug = await this.prisma.product.findFirst({
        where: { slug: data.slug, id: { not: id } },
      });
      if (existingSlug)
        throw new ConflictException(`Slug "${data.slug}" already exists`);
    }

    // Handle SKU uniqueness
    if (data.sku) {
      const existingSku = await this.prisma.product.findFirst({
        where: { sku: data.sku, id: { not: id } },
      });
      if (existingSku)
        throw new ConflictException(`SKU "${data.sku}" already exists`);
    }

    // Handle barcode uniqueness
    if (data.barcode) {
      const existingBarcode = await this.prisma.product.findFirst({
        where: { barcode: data.barcode, id: { not: id } },
      });
      if (existingBarcode)
        throw new ConflictException(`Barcode "${data.barcode}" already exists`);
    }

    if (images !== undefined) {
      data.images = this.normalizeImages(images);
    }

    if (tags !== undefined) {
      data.tags = tags;
    }

    // Validate salePrice < price
    const price =
      data.price ??
      (
        await this.prisma.product.findUnique({
          where: { id },
          select: { price: true },
        })
      )?.price;
    const salePrice = data.salePrice;
    if (salePrice !== undefined && price !== undefined && salePrice >= price) {
      throw new BadRequestException(
        "Sale price must be less than regular price",
      );
    }

    // Handle discount percent
    if (data.price && data.salePrice) {
      data.discountPercent = Math.round(
        ((data.price - data.salePrice) / data.price) * 100,
      );
    }

    return this.transform(
      this.prisma.$transaction(async (tx) => {
        const updated = await tx.product.update({ where: { id }, data });

        // Update attribute definitions
        if (attrDefsData) {
          await tx.productAttribute.deleteMany({ where: { productId: id } });
          if (attrDefsData.length > 0) {
            await tx.productAttribute.createMany({
              data: attrDefsData.map((a: any) => ({
                productId: id,
                name: a.name,
                values: a.values || [],
              })),
            });
          }
        }

        // Update variants
        if (variantsData) {
          const existingIds = (
            await tx.productVariant.findMany({
              where: { productId: id },
              select: { id: true },
            })
          ).map((v) => v.id);
          const incomingIds = variantsData
            .filter((v: any) => v.id)
            .map((v: any) => v.id);
          const toDelete = existingIds.filter(
            (eid) => !incomingIds.includes(eid),
          );
          if (toDelete.length > 0) {
            await tx.productVariant.deleteMany({
              where: { id: { in: toDelete } },
            });
          }

          for (const v of variantsData) {
            const variantData = {
              name: v.name,
              sku: v.sku || null,
              price: v.price || null,
              stock: v.stock || 0,
              colorCode: v.colorCode ?? null,
              sizeCode: v.sizeCode ?? null,
              attributes:
                typeof v.attributes === "object"
                  ? v.attributes
                  : v.attributes || {},
              images: this.normalizeImages(v.images),
              isActive: v.isActive ?? true,
            };
            if (v.id && incomingIds.includes(v.id)) {
              await tx.productVariant.update({
                where: { id: v.id },
                data: variantData,
              });
            } else {
              await tx.productVariant.create({
                data: {
                  ...variantData,
                  productId: id,
                  colorCode: v.colorCode ?? null,
                  sizeCode: v.sizeCode ?? null,
                },
              });
            }
          }
        }

        // Update specifications
        if (specsData) {
          await tx.productSpecification.deleteMany({
            where: { productId: id },
          });
          if (specsData.length > 0) {
            await tx.productSpecification.createMany({
              data: specsData.map((s: any, idx: number) => ({
                productId: id,
                name: s.name,
                value: s.value,
                sortOrder: s.sortOrder ?? idx,
              })),
            });
          }
        }

        // Update additional categories
        if (extraCategories) {
          await tx.productCategory.deleteMany({ where: { productId: id } });
          const allCategoryIds = [
            ...new Set([
              dto.categoryId ||
                (await tx.product.findUnique({
                  where: { id },
                  select: { categoryId: true },
                }))!.categoryId,
              ...extraCategories,
            ]),
          ];
          await tx.productCategory.createMany({
            data: allCategoryIds.map((catId: number) => ({
              productId: id,
              categoryId: catId,
            })),
          });
        } else if (dto.categoryId) {
          // Also sync product_categories when only categoryId changes
          const existingPrimary = await tx.productCategory.findFirst({
            where: { productId: id, categoryId: dto.categoryId },
          });
          if (!existingPrimary) {
            await tx.productCategory.create({
              data: { productId: id, categoryId: dto.categoryId },
            });
          }
        }

        return updated;
      }),
    );
  }

  async remove(id: number) {
    await this.findById(id);
    return this.prisma.product.delete({ where: { id } });
  }

  async bulkDelete(ids: number[]) {
    return this.prisma.product.deleteMany({ where: { id: { in: ids } } });
  }

  async bulkUpdate(
    ids: number[],
    data: {
      isActive?: boolean;
      publishStatus?: string;
      status?: string;
      categoryId?: number;
    },
  ) {
    return this.prisma.product.updateMany({
      where: { id: { in: ids } },
      data: data as any,
    });
  }

  async bulkPriceUpdate(
    ids: number[],
    operation: "set" | "percent" | "fixed",
    value: number,
    target: "price" | "salePrice",
  ) {
    const products = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, price: true, salePrice: true },
    });
    const updates = products.map((p) => {
      const current = (
        target === "price" ? p.price : p.salePrice || p.price
      ).toNumber();
      let newValue: number;
      switch (operation) {
        case "set":
          newValue = value;
          break;
        case "percent":
          newValue = Math.round(current * (1 + value / 100));
          break;
        case "fixed":
          newValue = current + value;
          break;
      }
      if (newValue < 0) newValue = 0;
      return this.prisma.product.update({
        where: { id: p.id },
        data: { [target]: newValue },
      });
    });
    return this.prisma.$transaction(updates);
  }

  async bulkImport(products: any[]) {
    const results: { title: string; success: boolean; error?: string }[] = [];
    for (const p of products) {
      try {
        const slug =
          p.slug ||
          p.title?.replace(/\s+/g, "-").toLowerCase() ||
          `import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const category = p.categoryId
          ? await this.prisma.category.findUnique({
              where: { id: Number(p.categoryId) },
            })
          : null;
        await this.create({
          title: p.title || "بدون عنوان",
          slug,
          price: Number(p.price) || 0,
          salePrice: p.salePrice ? Number(p.salePrice) : undefined,
          stock: Number(p.stock) || 0,
          categoryId: category?.id || 1,
          status: p.status
            ? (p.status.toUpperCase() as ProductStatus)
            : ProductStatus.IN_STOCK,
          isActive: p.isActive !== undefined ? Boolean(p.isActive) : true,
          tags: p.tags
            ? String(p.tags)
                .split(",")
                .map((t: string) => t.trim())
            : [],
        } as any);
        results.push({ title: p.title, success: true });
      } catch (err: any) {
        results.push({ title: p.title, success: false, error: err.message });
      }
    }
    return results;
  }

  async updateImages(id: number, images: { url: string; alt?: string }[]) {
    await this.findById(id);
    return this.prisma.product.update({
      where: { id },
      data: { images: this.normalizeImages(images) },
    });
  }

  async upsertFromAccounting(data: any) {
    const accountingCode = String(data.code_kala);

    if (!accountingCode || accountingCode === "undefined") {
      throw new Error("code_kala is required");
    }

    const title =
      data.name_kala?.toString().trim() || `Product ${accountingCode}`;

    const description = data.name2_kala?.toString().trim();

    const height = data.ertefaekala;
    const width = data.arzekala;
    const length = data.tolkala;
    const weight = data.vazn_kala;

    const barcode = data.barcode_kala ? String(data.barcode_kala) : null;

    /*
     * Category: Group 1 = Parent, Group 2 = Child
     */
   let categoryId: number;

const parentCode = String(data.code_kala_group ?? "").trim();
const parentAccountingCode =
  parentCode && parentCode !== "0" ? parentCode : "0";

const parentName =
  data.name_kala_group?.toString().trim() || "سایر محصولات";

// پیدا کردن یا ساخت دسته اصلی
let parentCategory = await this.prisma.category.findUnique({
  where: { accountingCode: parentAccountingCode },
});

if (!parentCategory) {
  const parentSlug = `accounting-${parentAccountingCode}`;

  parentCategory = await this.prisma.category.create({
    data: {
      name: parentName,
      slug: parentSlug,
      accountingCode: parentAccountingCode,
    },
  });
} else if (parentCategory.name !== parentName) {
  parentCategory = await this.prisma.category.update({
    where: { id: parentCategory.id },
    data: { name: parentName },
  });
}

// پیدا کردن یا ساخت زیرگروه
const childCode = String(data.code_kala_group2 ?? "").trim();
const childName = data.name_kala_group2?.toString().trim();

if (childCode && childCode !== "0" && childName) {
  const childAccountingCode =
    `g2:${parentAccountingCode}:${childCode}`;

  let childCategory = await this.prisma.category.findUnique({
    where: { accountingCode: childAccountingCode },
  });

  if (!childCategory) {
    const childSlug =
      `accounting-g2-${parentAccountingCode}-${childCode}`;

    childCategory = await this.prisma.category.create({
      data: {
        name: childName,
        slug: childSlug,
        accountingCode: childAccountingCode,
        parentId: parentCategory.id,
      },
    });
  } else if (
    childCategory.name !== childName ||
    childCategory.parentId !== parentCategory.id
  ) {
    childCategory = await this.prisma.category.update({
      where: { id: childCategory.id },
      data: {
        name: childName,
        parentId: parentCategory.id,
      },
    });
  }

  categoryId = childCategory.id;
} else {
  categoryId = parentCategory.id;
}

    /*
     * Active status
     *
     * frshbsthe = فروش بسته شده؟
     * froshclose = فروش بسته؟
     *
     * در صورتی که یکی از این‌ها true باشد،
     * محصول را غیرفعال می‌کنیم.
     */
    // const isActive =
    //   data.frshbsthe === true &&
    //   data.froshclose !== true
    //     ? false
    //     : data.froshclose === true
    //       ? false
    //       : true;
    const isActive = data.DisplayWeb !== false;

    /*
     * Price
     */

    /*
     * Price from accounting, including tax
     */
    const accountingPrice = Number(data.PriceSale1 ?? 0);

    const taxPercent =
      data.maleyatkala !== null &&
      data.maleyatkala !== undefined &&
      Number.isFinite(Number(data.maleyatkala))
        ? Number(data.maleyatkala)
        : null;

    const priceWithTax = Number(data.pricesale1withtax);

    const price =
      data.pricesale1withtax !== null &&
      data.pricesale1withtax !== undefined &&
      Number.isFinite(priceWithTax) &&
      priceWithTax > 0
        ? Math.round(priceWithTax)
        : Math.round(accountingPrice * (1 + (taxPercent ?? 0) / 100));

    /*
     * Accounting modified date
     */
    const accountingLastModified = data.LastModified2
      ? new Date(data.LastModified2)
      : null;

    /*
     * Find existing product
     */
    const existing = await this.prisma.product.findUnique({
      where: {
        accountingCode,
      },
    });

    /*
     * Stable slug
     */
    let slug = existing?.slug;

    if (!slug) {
      slug = `accounting-${accountingCode}`;
    }

    /*
     * Data for Prisma
     */
    let safeBarcode: string | null = barcode;

    if (barcode) {
      const barcodeOwner = await this.prisma.product.findUnique({
        where: {
          barcode,
        },
        select: {
          id: true,
          accountingCode: true,
        },
      });

      if (barcodeOwner && barcodeOwner.id !== existing?.id) {
        console.warn(
          `Barcode ${barcode} برای کالای ${accountingCode} تکراری است. ` +
            `متعلق به accountingCode=${barcodeOwner.accountingCode} است.`,
        );

        safeBarcode = null;
      }
    }

    const accountingTaxPercent =
      data.maleyatkala !== null &&
      data.maleyatkala !== undefined &&
      Number.isFinite(Number(data.maleyatkala))
        ? Number(data.maleyatkala)
        : null;

    const productData: any = {
      title,
      description,
      height,
      width,
      length,
      weight,
      slug,
      price,
      isActive,
      accountingCode,
      accountingPrice,
      accountingTaxPercent: taxPercent,
      accountingLastModified,
      accountingSyncedAt: new Date(),
      ...(safeBarcode ? { barcode: safeBarcode } : {}),
      ...(categoryId ? { categoryId } : {}),
    };

    /*
     * Create
     */
    if (!existing) {
      const createdProduct = await this.prisma.product.create({
        data: productData,
      });

      return {
        created: true,
        updated: false,
        product: createdProduct,
      };
    }

    /*
     * Update
     */
    const updatedProduct = await this.prisma.product.update({
      where: {
        id: existing.id,
      },
      data: productData,
    });

    return {
      created: false,
      updated: true,
      product: updatedProduct,
    };
  }

  async updateImagesFromAccounting(data: any) {
    const accountingCode = String(data.code_kala);

    if (!accountingCode || accountingCode === "undefined") {
      throw new Error("code_kala is required");
    }

    const product = await this.prisma.product.findUnique({
      where: {
        accountingCode,
      },
      select: {
        id: true,
        images: true,
      },
    });

    if (!product) {
      throw new Error(
        `Product with accountingCode=${accountingCode} not found`,
      );
    }

    const uploadDir = join(process.cwd(), "apps", "api", "uploads", "products");

    await mkdir(uploadDir, {
      recursive: true,
    });

    const images: Array<{
      url: string;
      alt: string;
    }> = [];

    if (data.image1) {
      const buffer1 = Buffer.from(data.image1, "base64");

      const filename1 = `${accountingCode}-1.jpg`;

      await writeFile(join(uploadDir, filename1), buffer1);

      images.push({
        url: `/uploads/products/${filename1}`,
        alt: "",
      });
    }

    if (data.image2) {
      const buffer2 = Buffer.from(data.image2, "base64");

      const filename2 = `${accountingCode}-2.jpg`;

      await writeFile(join(uploadDir, filename2), buffer2);

      images.push({
        url: `/uploads/products/${filename2}`,
        alt: "",
      });
    }

    await this.prisma.product.update({
      where: {
        id: product.id,
      },
      data: {
        images,
      },
    });

    return {
      success: true,
      productId: product.id,
      images,
    };
  }

  async updateStockFromAccounting(data: {
    codekala: number;
    codeanbar: number;
    basteh: number;
    joz: number;
    qty: number;
  }) {
    const accountingCode = String(data.codekala);
    const warehouseCode = String(data.codeanbar);

    if (!accountingCode || accountingCode === "undefined") {
      throw new Error("codekala is required");
    }

    if (!warehouseCode || warehouseCode === "undefined") {
      throw new Error("codeanbar is required");
    }

    const quantity = Number(data.qty ?? 0);
    const basteh = Number(data.basteh ?? 0);
    const joz = Number(data.joz ?? 0);

    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(basteh) ||
      !Number.isFinite(joz)
    ) {
      throw new Error("Invalid stock values");
    }

    const product = await this.prisma.product.findUnique({
      where: { accountingCode },
      select: {
        id: true,
        trackVariantStock: true,
      },
    });

    if (!product) {
      throw new Error(
        `Product with accountingCode=${accountingCode} not found`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.accountingStock.upsert({
        where: {
          accountingCode_warehouseCode: {
            accountingCode,
            warehouseCode,
          },
        },

        create: {
          accountingCode,
          warehouseCode,
          basteh,
          joz,
          quantity,
          productId: product.id,
        },

        update: {
          basteh,
          joz,
          quantity,
          productId: product.id,
        },
      });

      // موجودی والد همیشه از مجموع موجودی‌های حسابداری محاسبه می‌شود.
      const totalStock = await tx.accountingStock.aggregate({
        where: { productId: product.id },
        _sum: { quantity: true },
      });

      const accountingTotal = Number(totalStock._sum.quantity ?? 0);

      await tx.product.update({
        where: { id: product.id },
        data: {
          stock: Math.max(0, Math.round(accountingTotal)),
        },
      });
    }); // پایان تراکنش

    return {
      success: true,
      productId: product.id,
      accountingCode,
      warehouseCode,
    };
  }

  async processAccountingReturnSaleLine(data: {
    invoiceNumber: number;
    referenceNumber: number;
    productCode: string;
    quantity: number;
    description: string;
  }) {
    const {
      invoiceNumber,
      referenceNumber,
      productCode,
      quantity,
      description,
    } = data;

    if (
      !Number.isInteger(invoiceNumber) ||
      invoiceNumber < 1 ||
      !Number.isInteger(referenceNumber) ||
      referenceNumber < 1 ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !productCode?.trim()
    ) {
      throw new Error("Invalid accounting return sale line data");
    }

    const match = /^(\d+)-(\d+)$/.exec(description);

    if (!match) {
      throw new Error(
        "description must use colorCode-sizeCode format, e.g. 2-1",
      );
    }

    const colorCode = match[1];
    const sizeCode = match[2];

    // جلوگیری از افزایش دوباره موجودی برای ردیف پردازش‌شده
    const existing = await this.prisma.accountingReturnSaleLine.findUnique({
      where: {
        invoiceNumber_referenceNumber: {
          invoiceNumber,
          referenceNumber,
        },
      },
    });

    if (existing?.status === "PROCESSED") {
      return {
        success: true,
        alreadyProcessed: true,
        invoiceNumber,
        referenceNumber,
      };
    }

    if (existing) {
      throw new Error(
        `Return sale line already exists with status ${existing.status}`,
      );
    }

    const product = await this.prisma.product.findUnique({
      where: { accountingCode: productCode.trim() },
      select: {
        id: true,
        trackVariantStock: true,
      },
    });

    if (!product) {
      throw new Error(`Product not found: ${productCode}`);
    }

    if (!product.trackVariantStock) {
      throw new Error(
        `Product ${productCode} is not configured for variant stock`,
      );
    }

    const variant = await this.prisma.productVariant.findFirst({
      where: {
        productId: product.id,
        colorCode,
        sizeCode,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!variant) {
      throw new Error(
        `Active variant not found for product ${productCode}, ${description}`,
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.accountingReturnSaleLine.create({
          data: {
            invoiceNumber,
            referenceNumber,
            productCode: productCode.trim(),
            quantity,
            description,
            status: "PENDING",
          },
        });

        // افزایش موجودی واریانت بابت برگشت از فروش
        const updated = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            isActive: true,
          },
          data: {
            stock: {
              increment: quantity,
            },
          },
        });

        if (updated.count !== 1) {
          throw new Error(
            `Could not increase stock for product ${productCode}, variant ${description}`,
          );
        }

        // ثبت موفقیت پردازش ردیف برگشت از فروش
        await tx.accountingReturnSaleLine.update({
          where: {
            invoiceNumber_referenceNumber: {
              invoiceNumber,
              referenceNumber,
            },
          },
          data: {
            status: "PROCESSED",
            processedAt: new Date(),
          },
        });

        return {
          success: true,
          alreadyProcessed: false,
          invoiceNumber,
          referenceNumber,
          productId: product.id,
          variantId: variant.id,
          quantity,
        };
      });
    } catch (error: any) {
      // مدیریت ارسال هم‌زمان یک ردیف برگشت از فروش
      if (error?.code === "P2002") {
        const duplicate = await this.prisma.accountingReturnSaleLine.findUnique(
          {
            where: {
              invoiceNumber_referenceNumber: {
                invoiceNumber,
                referenceNumber,
              },
            },
          },
        );

        if (duplicate?.status === "PROCESSED") {
          return {
            success: true,
            alreadyProcessed: true,
            invoiceNumber,
            referenceNumber,
          };
        }
      }

      throw error;
    }
  }

  async processAccountingInvoiceLine(data: {
    invoiceNumber: number;
    referenceNumber: number;
    productCode: string;
    quantity: number;
    description: string;
  }) {
    const {
      invoiceNumber,
      referenceNumber,
      productCode,
      quantity,
      description,
    } = data;

    if (
      !Number.isInteger(invoiceNumber) ||
      invoiceNumber < 1 ||
      !Number.isInteger(referenceNumber) ||
      referenceNumber < 1 ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !productCode?.trim()
    ) {
      throw new Error("Invalid accounting invoice line data");
    }

    const match = /^(\d+)-(\d+)$/.exec(description);

    if (!match) {
      throw new Error(
        "description must use colorCode-sizeCode format, e.g. 2-1",
      );
    }

    const colorCode = match[1];
    const sizeCode = match[2];

    // جلوگیری از کسر دوباره موجودی برای ردیف پردازش‌شده
    const existing = await this.prisma.accountingInvoiceLine.findUnique({
      where: {
        invoiceNumber_referenceNumber: {
          invoiceNumber,
          referenceNumber,
        },
      },
    });

    if (existing?.status === "PROCESSED") {
      return {
        success: true,
        alreadyProcessed: true,
        invoiceNumber,
        referenceNumber,
      };
    }

    if (existing) {
      throw new Error(
        `Invoice line already exists with status ${existing.status}`,
      );
    }

    const product = await this.prisma.product.findUnique({
      where: { accountingCode: productCode.trim() },
      select: {
        id: true,
        trackVariantStock: true,
      },
    });

    if (!product) {
      throw new Error(`Product not found: ${productCode}`);
    }

    if (!product.trackVariantStock) {
      throw new Error(
        `Product ${productCode} is not configured for variant stock`,
      );
    }

    const variant = await this.prisma.productVariant.findFirst({
      where: {
        productId: product.id,
        colorCode,
        sizeCode,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!variant) {
      throw new Error(
        `Active variant not found for product ${productCode}, ${description}`,
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.accountingInvoiceLine.create({
          data: {
            invoiceNumber,
            referenceNumber,
            productCode: productCode.trim(),
            quantity,
            description,
            status: "PENDING",
          },
        });

        // کاهش موجودی فقط در صورت کافی بودن موجودی تنوع
        const updated = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            stock: { gte: quantity },
          },
          data: {
            stock: { decrement: quantity },
          },
        });

        if (updated.count !== 1) {
          throw new Error(
            `Insufficient stock for product ${productCode}, variant ${description}`,
          );
        }

        // ثبت موفقیت پردازش ردیف فاکتور
        await tx.accountingInvoiceLine.update({
          where: {
            invoiceNumber_referenceNumber: {
              invoiceNumber,
              referenceNumber,
            },
          },
          data: {
            status: "PROCESSED",
            processedAt: new Date(),
          },
        });

        return {
          success: true,
          alreadyProcessed: false,
          invoiceNumber,
          referenceNumber,
          productId: product.id,
          variantId: variant.id,
          quantity,
        };
      });
    } catch (error: any) {
      // مدیریت ارسال هم‌زمان یک ردیف فاکتور
      if (error?.code === "P2002") {
        const duplicate = await this.prisma.accountingInvoiceLine.findUnique({
          where: {
            invoiceNumber_referenceNumber: {
              invoiceNumber,
              referenceNumber,
            },
          },
        });

        if (duplicate?.status === "PROCESSED") {
          return {
            success: true,
            alreadyProcessed: true,
            invoiceNumber,
            referenceNumber,
          };
        }
      }

      throw error;
    }
  }

  async getStockDiscrepancies() {
    const products = await this.prisma.product.findMany({
      where: { trackVariantStock: true },
      select: {
        id: true,
        title: true,
        accountingCode: true,
        stock: true,
        variants: {
          select: {
            id: true,
            name: true,
            sku: true,
            stock: true,
            isActive: true,
          },
        },
      },
      orderBy: { title: "asc" },
    });

    return products
      .map((product) => {
        const variantStock = product.variants.reduce(
          (sum, variant) => sum + variant.stock,
          0,
        );

        return {
          ...product,
          accountingStock: product.stock,
          variantStock,
          discrepancy: product.stock - variantStock,
        };
      })
      .filter((product) => product.discrepancy !== 0);
  }

  async updateVariantStocks(
    productId: number,
    updates: { variantId: number; stock: number }[],
  ) {
    if (
      !Number.isInteger(productId) ||
      productId < 1 ||
      !Array.isArray(updates) ||
      updates.length === 0
    ) {
      throw new BadRequestException("Invalid product or variant stock data");
    }

    const seen = new Set<number>();

    for (const item of updates) {
      if (
        !Number.isInteger(item.variantId) ||
        item.variantId < 1 ||
        !Number.isInteger(item.stock) ||
        item.stock < 0 ||
        seen.has(item.variantId)
      ) {
        throw new BadRequestException("Invalid or duplicate variant stock");
      }

      seen.add(item.variantId);
    }

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: { id: true, trackVariantStock: true },
      });

      if (!product) {
        throw new NotFoundException("Product not found");
      }

      if (!product.trackVariantStock) {
        throw new BadRequestException(
          "Variant stock tracking is disabled for this product",
        );
      }

      const variants = await tx.productVariant.findMany({
        where: { productId },
        select: { id: true },
      });

      const validIds = new Set(variants.map((variant) => variant.id));

      if (updates.some((item) => !validIds.has(item.variantId))) {
        throw new BadRequestException(
          "A variant does not belong to this product",
        );
      }

      for (const item of updates) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: item.stock },
        });
      }

      const updatedProduct = await tx.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          title: true,
          stock: true,
          variants: {
            select: { id: true, name: true, sku: true, stock: true },
          },
        },
      });

      if (!updatedProduct) {
        throw new NotFoundException("Product not found");
      }

      const variantStock = updatedProduct.variants.reduce(
        (sum, variant) => sum + variant.stock,
        0,
      );

      return {
        ...updatedProduct,
        accountingStock: updatedProduct.stock,
        variantStock,
        discrepancy: updatedProduct.stock - variantStock,
      };
    });
  }
}
